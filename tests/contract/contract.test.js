/* global process */
// Runs the client library against a real PostgREST and a real Supabase project.
//
// Two modes share this file:
//   * Docker (npm run test:contract): plain Postgres + PostgREST on port 3901, with
//     tests/contract/alias.mjs pointing src/lib/supabase.js at the local test client.
//   * Local Supabase (npm run test:supabase): the app's own client, built from the
//     VITE_SUPABASE_* variables that the script reads from the running stack.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../../src/lib/queries.js'
import { supabase } from '../../src/lib/supabase.js'
import { cardStatusText, detailStatusText, openStatus } from '../../src/lib/hours.js'

// The client base the library actually uses, so the image address is checked in both modes.
const BASE = process.env.VITE_SUPABASE_URL ?? process.env.REST_URL ?? 'http://127.0.0.1:3901'

const CARD_KEYS = ['cover_image_path', 'food_type_ids', 'halal_status', 'hours', 'id', 'is_vegan', 'is_vegetarian', 'location_group',
  'location_groups', 'location_id', 'location_ids', 'name', 'price_level', 'primary_food_type', 'rating_avg', 'review_count', 'walking_minutes']

test('home: sections in order, max 10 cards, hidden places and empty sections left out', async () => {
  const home = await api.getHome()
  assert.deepEqual(home.map(s => s.title), ['Murah² Pls', 'Port lepak'])
  assert.equal(home[0].restaurants.length, 10)
  assert.deepEqual(home[0].restaurants.map(r => r.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.deepEqual(home[1].restaurants.map(r => r.id), [3])
  assert.deepEqual(Object.keys(home[0].restaurants[0]).sort(), CARD_KEYS)
  const first = home[0].restaurants[0]
  assert.equal(typeof first.id, 'number')
  assert.equal(first.rating_avg, 3, 'numeric arrives as a JSON number')
  assert.equal(first.review_count, 25)
  assert.deepEqual(first.food_type_ids, [1, 2])
  assert.equal(first.primary_food_type, 'Nasi Campur')
  assert.deepEqual(first.hours, [{ day: 5, opens: '11:00', closes: '15:00' }, { day: 5, opens: '18:00', closes: '02:00' }])
  const noReviews = home[0].restaurants[1]
  assert.equal(noReviews.rating_avg, null)
  assert.equal(noReviews.review_count, 0)
  assert.deepEqual(noReviews.food_type_ids, [3])
  assert.deepEqual(home[0].restaurants[2].hours, [])
  assert.deepEqual([first.location_ids, first.location_groups], [[1], ['kolej']], 'one location: just the main one')
  const tagged = home[0].restaurants[3]
  assert.equal(tagged.id, 4)
  assert.equal(tagged.location_id, 5, 'the main location stays the one on the card')
  assert.equal(tagged.location_group, 'arked')
  assert.deepEqual(tagged.location_ids, [5, 4], 'main first, then the extra tags, no repeats')
  assert.deepEqual(tagged.location_groups, ['arked', 'kolej'], 'distinct groups')
})

test('filter options are sorted for chips', async () => {
  const { foodTypes, locations } = await api.getFilterOptions()
  assert.deepEqual(foodTypes.map(f => f.name), ['Nasi Campur', 'Ayam Gepuk', 'Western'])
  assert.deepEqual(locations.map(l => [l.code, l.location_group]), [['KTR', 'kolej'], ['FKE', 'fakulti'], ['TU', 'luar'],
    ['KTF', 'kolej'], ['Arked Meranti', 'arked']])
})

test('results: pages of 20 in a stable order, ending with nextPage null', async () => {
  const one = await api.searchRestaurants()
  assert.equal(one.restaurants.length, 20)
  assert.equal(one.nextPage, 1)
  const two = await api.searchRestaurants({ page: 1 })
  assert.equal(two.restaurants.length, 5)
  assert.equal(two.nextPage, null)
  const all = [...one.restaurants, ...two.restaurants]
  assert.equal(new Set(all.map(r => r.id)).size, 25, 'no repeats or gaps, and the hidden place is absent')
  assert.deepEqual(all.map(r => r.name), [...all.map(r => r.name)].sort((a, b) => a < b ? -1 : a > b ? 1 : 0))
  const past = await api.searchRestaurants({ page: 5 })
  assert.deepEqual(past, { restaurants: [], nextPage: null }, 'a page past the end is empty, not an error')
})

test('results: filters combine with AND across groups and OR inside a group', async () => {
  const ft = await api.searchRestaurants({ foodTypeIds: [2, 3] })
  assert.deepEqual(ft.restaurants.map(r => r.id).sort(), [1, 2])
  const loc = await api.searchRestaurants({ locationIds: [3] })
  assert.ok(loc.restaurants.every(r => r.location_group === 'luar'))
  const both = await api.searchRestaurants({ locationIds: [1, 2], priceLevels: [2] })
  assert.ok(both.restaurants.length > 0)
  assert.ok(both.restaurants.every(r => r.price_level === 2 && r.location_id !== 3))
})

test('results: an extra location tag matches, the main location stays on the card', async () => {
  const ktf = await api.searchRestaurants({ locationIds: [4] })
  assert.deepEqual(ktf.restaurants.map(r => r.id), [4], 'place 4 is in an arked but also tagged KTF')
  assert.equal(ktf.restaurants[0].location_id, 5)
  const arked = await api.searchRestaurants({ locationIds: [5] })
  assert.deepEqual(arked.restaurants.map(r => r.id), [4])
  const either = await api.searchRestaurants({ locationIds: [4, 3] })
  assert.ok(either.restaurants.some(r => r.id === 4), 'OR inside the group keeps the tagged place')
  assert.ok(either.restaurants.some(r => r.location_id === 3), 'and the places of the other chip')
  assert.ok(either.restaurants.every(r => r.id === 4 || r.location_id === 3))
  const both = await api.searchRestaurants({ locationIds: [4], priceLevels: [1] })
  assert.deepEqual(both.restaurants.map(r => r.id), [4], 'AND with price keeps a match')
  const none = await api.searchRestaurants({ locationIds: [4], priceLevels: [2] })
  assert.deepEqual(none.restaurants, [], 'AND with price drops it')
  const food = await api.searchRestaurants({ locationIds: [4], foodTypeIds: [3] })
  assert.deepEqual(food.restaurants, [], 'AND with food type drops it')
})

test('results: text matches name only, ignores case, and % _ \\ * match as typed', async () => {
  assert.deepEqual((await api.searchRestaurants({ text: '  kedai 0' })).restaurants.length, 9)
  assert.deepEqual((await api.searchRestaurants({ text: '100%' })).restaurants.map(r => r.name), ['Kafe 100% Sedap'])
  assert.deepEqual((await api.searchRestaurants({ text: 'nasi_lemak' })).restaurants.map(r => r.name), ['Nasi_Lemak Corner'])
  assert.deepEqual((await api.searchRestaurants({ text: 'kedai_0' })).restaurants, [], '_ is not a wildcard')
  assert.deepEqual((await api.searchRestaurants({ text: '%' })).restaurants.map(r => r.name), ['Kafe 100% Sedap'], '% is not a wildcard')
  assert.deepEqual((await api.searchRestaurants({ text: 'a\\b' })).restaurants, [])
  assert.deepEqual((await api.searchRestaurants({ text: '*' })).restaurants, [], '* is not a wildcard')
  assert.deepEqual((await api.searchRestaurants({ text: 'Kedai*01' })).restaurants, [], '* inside the text is not a wildcard')
  assert.deepEqual((await api.searchRestaurants({ text: 'Sample*01' })).restaurants, [], '* matches as typed and no name contains it')
  assert.deepEqual((await api.searchRestaurants({ text: 'Nasi Campur' })).restaurants, [], 'food type names are not searched')
})

test('detail: full shape, sorted children, and null for missing or hidden places', async () => {
  const r = await api.getRestaurant(1)
  assert.deepEqual(r.location, { id: 1, code: 'KTR', name: 'Kolej Tun Razak', location_group: 'kolej' })
  assert.deepEqual(r.food_types, [{ id: 1, name: 'Nasi Campur' }, { id: 2, name: 'Ayam Gepuk' }])
  assert.deepEqual(r.opening_hours, [{ day: 5, opens: '11:00', closes: '15:00' }, { day: 5, opens: '18:00', closes: '02:00' }])
  assert.deepEqual(r.menu_images.map(m => m.image_path), ['restaurants/1/menu-1.webp', 'restaurants/1/menu-2.webp'])
  assert.deepEqual(r.social_links, { instagram: 'https://instagram.com/kedai01' })
  assert.equal(r.last_verified, '2026-11-20')
  assert.deepEqual(r.latest_reviews.map(x => x.body), ['Review 25', 'Review 24', 'Review 23'])
  assert.equal(r.latest_reviews[0].username, 'user25')
  assert.match(r.latest_reviews[0].created_at, /^2026-11-26T04:00:00\+00:00$/)
  assert.deepEqual(r.stats, { review_count: 25, rating_avg: 3, count_1: 5, count_2: 5, count_3: 5, count_4: 5, count_5: 5 })
  assert.equal(await api.getRestaurant(26), null, 'hidden')
  assert.equal(await api.getRestaurant(9999), null, 'missing')
  assert.equal((await api.getRestaurant(2)).stats.review_count, 0)
  assert.equal((await api.getRestaurant(3)).food_types.length, 0)
})

test('reviews: newest first, approved only, 20 per page', async () => {
  const one = await api.getReviews(1)
  assert.equal(one.reviews.length, 20)
  assert.equal(one.nextPage, 1)
  assert.equal(one.reviews[0].body, 'Review 25')
  assert.ok(one.reviews.some(x => x.username === null), 'no name comes back as null')
  const two = await api.getReviews(1, 1)
  assert.equal(two.reviews.length, 5)
  assert.equal(two.nextPage, null)
  assert.deepEqual((await api.getReviews(26)).reviews, [], 'reviews of a hidden place are hidden')
})

test('add a review: accepted without reading back, stays hidden, server rejects bad values', async () => {
  const before = (await api.getReviewStats(2)).review_count
  await api.addReview({ restaurantId: 2, username: '  Ali  ', rating: 4, body: '  Sedap  ' })
  await api.addReview({ restaurantId: 2, rating: 5 })
  assert.equal((await api.getReviewStats(2)).review_count, before, 'unapproved reviews are not counted')
  assert.deepEqual(api.cleanReview({ restaurantId: 2, username: '   ', rating: 3, body: '' }),
    { restaurant_id: 2, username: null, rating: 3, body: null })
  assert.throws(() => api.cleanReview({ restaurantId: 2, rating: 0 }), { kind: 'invalid' })
  assert.throws(() => api.cleanReview({ restaurantId: 2, rating: 4, username: 'x'.repeat(31) }), { kind: 'invalid' })
  // Skip the client checks to prove the server enforces the same rules.
  const attempts = {
    rating6: { restaurant_id: 2, rating: 6 },
    emptyName: { restaurant_id: 2, rating: 3, username: '' },
    longBody: { restaurant_id: 2, rating: 3, body: 'x'.repeat(501) },
    hiddenPlace: { restaurant_id: 26, rating: 5 },
    missingPlace: { restaurant_id: 9999, rating: 5 },
    selfApprove: { restaurant_id: 2, rating: 5, is_approved: true },
  }
  for (const [label, row] of Object.entries(attempts)) {
    const { error, status } = await supabase.from('reviews').insert(row)
    assert.ok(error, `${label} must fail`)
    console.log(`    ${label}: HTTP ${status} ${error.code} ${error.message}`)
  }
  const readBack = await supabase.from('reviews').insert({ restaurant_id: 2, rating: 3 }).select()
  console.log(`    readBack: HTTP ${readBack.status} ${readBack.error?.code} ${readBack.error?.message}`)
  assert.ok(readBack.error, 'insert with .select() fails because the new row is not readable')
  const update = await supabase.from('reviews').update({ rating: 1 }).eq('id', 1)
  const del = await supabase.from('reviews').delete().eq('id', 1)
  console.log(`    update: HTTP ${update.status} ${update.error?.code}; delete: HTTP ${del.status} ${del.error?.code}`)
  assert.ok(update.error && del.error)
})

test('location tags: anon can read them but not write them, and not those of a hidden place', async () => {
  const read = await supabase.from('restaurant_locations').select('restaurant_id, location_id, sort_order')
    .eq('restaurant_id', 4).order('sort_order')
  assert.equal(read.error, null)
  assert.deepEqual(read.data, [
    { restaurant_id: 4, location_id: 5, sort_order: 0 },
    { restaurant_id: 4, location_id: 4, sort_order: 1 },
  ])
  const hidden = await supabase.from('restaurant_locations').select('location_id').eq('restaurant_id', 26)
  assert.equal(hidden.error, null)
  assert.deepEqual(hidden.data, [], 'tags of an inactive place are not readable')
  const ins = await supabase.from('restaurant_locations').insert({ restaurant_id: 2, location_id: 4 })
  const upd = await supabase.from('restaurant_locations').update({ sort_order: 9 }).eq('restaurant_id', 4)
  const del = await supabase.from('restaurant_locations').delete().eq('restaurant_id', 4)
  assert.ok(ins.error, 'insert refused')
  assert.ok(upd.error, 'update refused')
  assert.ok(del.error, 'delete refused')
  const after = await supabase.from('restaurant_locations').select('location_id').eq('restaurant_id', 4)
  assert.equal(after.data.length, 2, 'nothing was changed or removed')
})

test('saved: keeps saved order, reports ids the server no longer has, no request when empty', async () => {
  const saved = await api.getSavedRestaurants([5, 26, 1, 9999])
  assert.deepEqual(saved.restaurants.map(r => r.id), [5, 1])
  assert.deepEqual(saved.missingIds, [26, 9999])
  assert.deepEqual(await api.getSavedRestaurants([]), { restaurants: [], missingIds: [] })
})

test('fortune: filters, empty saved list, and no match', async () => {
  assert.deepEqual(await api.rollFortune({ saved: true, savedIds: [] }), { status: 'no_saved' })
  for (let i = 0; i < 10; i++) {
    const any = await api.rollFortune()
    assert.equal(any.status, 'match')
    assert.notEqual(any.restaurant.id, 26)
  }
  const outside = await api.rollFortune({ outside: true })
  assert.equal(outside.restaurant.location_group, 'luar')
  const campus = await api.rollFortune({ campus: true, budget: true })
  assert.ok(campus.restaurant.location_groups.some(g => ['kolej', 'fakulti', 'arked'].includes(g)))
  assert.equal(campus.restaurant.price_level, 1)
  assert.deepEqual(Object.keys(campus.restaurant).sort(), CARD_KEYS)
  const arkedCampus = await api.rollFortune({ saved: true, savedIds: [4], campus: true })
  assert.equal(arkedCampus.restaurant.id, 4, 'a place only in an arked and a college counts as campus')
  assert.deepEqual(await api.rollFortune({ saved: true, savedIds: [4], outside: true }), { status: 'no_match' })
  assert.equal((await api.rollFortune({ saved: true, savedIds: [1] })).restaurant.id, 1)
  assert.deepEqual(await api.rollFortune({ saved: true, savedIds: [26] }), { status: 'no_match' })
  const ids = new Set()
  for (let i = 0; i < 30; i++) ids.add((await api.rollFortune({ saved: true, savedIds: [1, 2, 4] })).restaurant.id)
  assert.ok(ids.size > 1, 'results vary between rolls')
})

test('image addresses are built from stored paths', () => {
  assert.equal(api.imageUrl('restaurants/1/cover.webp'),
    `${BASE}/storage/v1/object/public/images/restaurants/1/cover.webp`)
  assert.equal(api.imageUrl(null), null)
})

test('network failure arrives with no error code, which is what the client maps to a connection problem', async () => {
  const { offline } = await import('./offline.js')
  const { error } = await offline.from('food_types').select('id')
  console.log(`    network: code=${JSON.stringify(error?.code)} message=${error?.message}`)
  assert.ok(error)
  assert.equal(error.code, '')
})

const at = iso => new Date(iso) // all times below are Malaysia (+08:00)
const lunchDinner = [{ day: 5, opens: '11:00', closes: '15:00' }, { day: 5, opens: '18:00', closes: '02:00' }]
test('open status follows the hours rules in Malaysia time', () => {
  const s = (hours, iso) => openStatus(hours, at(iso))
  assert.deepEqual(s([], '2026-11-27T12:00:00+08:00'), { state: 'unknown' })
  assert.deepEqual(s(lunchDinner, '2026-11-27T12:00:00+08:00'), { state: 'open', closes: '15:00' }, 'Friday lunch')
  assert.deepEqual(s(lunchDinner, '2026-11-27T16:00:00+08:00'), { state: 'opens_later', opens: '18:00' }, 'Friday gap')
  assert.deepEqual(s(lunchDinner, '2026-11-27T23:00:00+08:00'), { state: 'open', closes: '02:00' }, 'Friday late')
  assert.deepEqual(s(lunchDinner, '2026-11-28T01:00:00+08:00'), { state: 'open', closes: '02:00' }, 'after midnight counts for Friday')
  assert.deepEqual(s(lunchDinner, '2026-11-28T02:00:00+08:00'), { state: 'closed' }, 'closing minute is closed')
  assert.deepEqual(s(lunchDinner, '2026-11-27T09:00:00+08:00'), { state: 'opens_later', opens: '11:00' })
  assert.deepEqual(s(lunchDinner, '2026-11-26T12:00:00+08:00'), { state: 'closed' }, 'Thursday has no slots')
  assert.deepEqual(s(lunchDinner, '2026-11-27T04:00:00Z'), { state: 'open', closes: '15:00' }, 'UTC input, Malaysia result')
  assert.deepEqual(s([{ day: 0, opens: '00:00', closes: '00:00' }], '2026-11-29T23:59:00+08:00'), { state: 'open24' })
  assert.deepEqual(s([{ day: 0, opens: '00:00', closes: '00:00' }], '2026-11-30T00:00:00+08:00'), { state: 'closed' }, 'Monday after a Sunday 24h')
  assert.deepEqual(s([{ day: 1, opens: '11:00', closes: '15:00' }, { day: 1, opens: '15:00', closes: '22:30' }], '2026-11-30T12:00:00+08:00'),
    { state: 'open', closes: '22:30' }, 'back-to-back slots merge')
  assert.equal(detailStatusText({ state: 'open', closes: '22:00' }), 'Open until - 10:00 pm')
  assert.equal(detailStatusText({ state: 'open', closes: '00:30' }), 'Open until - 12:30 am')
  assert.equal(detailStatusText({ state: 'opens_later', opens: '18:00' }), 'Opens at 6:00 pm')
  assert.equal(cardStatusText({ state: 'open', closes: '22:00' }), 'Open • Closes 10 PM')
  assert.equal(cardStatusText({ state: 'open', closes: '12:00' }), 'Open • Closes 12 PM')
  assert.equal(cardStatusText({ state: 'opens_later', opens: '18:30' }), 'Closed • Opens 6:30 PM')
  assert.equal(cardStatusText({ state: 'unknown' }), null)
})

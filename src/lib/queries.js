// MANE? API client. Every server call the app makes is in this file.
// Each function returns data or throws an ApiError, so TanStack Query can handle loading and errors.
import { supabase } from './supabase.js';

export const PAGE_SIZE = 20;

const CARD = 'id, name, cover_image_path, price_level, walking_minutes, halal_status, is_vegetarian, is_vegan, '
  + 'location_id, location_group, location_ids, location_groups, rating_avg, review_count, food_type_ids, primary_food_type, hours';
const REVIEW = 'id, username, rating, body, created_at';

export class ApiError extends Error {
  constructor(kind, message, cause) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind; // 'network' | 'invalid' | 'not_found' | 'server'
    this.cause = cause;
  }
}

/**
 * Turns a Supabase/PostgREST error into an ApiError. `writing` says the call submitted
 * values (addReview), where the database refusing the row is the user's input; on a read
 * the same refusal is a server or app problem.
 */
export function fail(error, { writing = false } = {}) {
  const code = error?.code;
  // supabase-js reports a failed fetch with an empty code and a "TypeError: ..." message.
  if (code === '') return new ApiError('network', 'Check your connection and try again.', error);
  // 23xxx: a check, foreign key, or not-null rule refused the values.
  if (typeof code === 'string' && code.startsWith('23')) return new ApiError('invalid', 'Something in the form is not valid.', error);
  // 42501: RLS or a missing grant. Only a refused insert points at the form.
  if (code === '42501' && writing) return new ApiError('invalid', 'Something in the form is not valid.', error);
  // Everything else, including a response with no code (for example an HTML 5xx page), is
  // a server or app problem. It is not a network error.
  return new ApiError('server', 'Something went wrong. Try again.', error);
}

async function run(query, options) {
  const { data, error } = await query;
  if (error) throw fail(error, options);
  return data;
}

/**
 * Postgres LIKE treats \ % _ as special, and a star is only special to PostgREST. Escape
 * all four so the text matches as typed inside a LIKE pattern.
 */
export function escapeLike(text) {
  return text.replace(/[\\%_*]/g, '\\$&');
}

/** Postgres regular expressions have more special characters than LIKE does. */
export function escapeRegex(text) {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}

export function imageUrl(path) {
  return path ? supabase.storage.from('images').getPublicUrl(path).data.publicUrl : null;
}

/** Home: sections in order, each with up to 10 cards. Empty sections are not returned. */
export async function getHome() {
  const rows = await run(supabase.from('collection_cards')
    .select(`collection_id, collection_title, ${CARD}`)
    .order('collection_sort').order('collection_id').order('item_sort').order('id'));
  const sections = [];
  for (const { collection_id, collection_title, ...card } of rows) {
    let section = sections.at(-1);
    if (section?.id !== collection_id) sections.push(section = { id: collection_id, title: collection_title, restaurants: [] });
    section.restaurants.push(card);
  }
  return sections;
}

/** Search screen chips. Location chips are grouped by the app: kolej, fakulti, arked, luar. */
export async function getFilterOptions() {
  const [foodTypes, locations] = await Promise.all([
    run(supabase.from('food_types').select('id, name').order('sort_order').order('id')),
    run(supabase.from('locations').select('id, code, name, location_group').order('sort_order').order('id')),
  ]);
  return { foodTypes, locations };
}

/**
 * Results. Groups combine with AND, chips in one group with OR. page starts at 0.
 * A place has one main location and can carry extra location tags; a location chip
 * matches any of them.
 */
export async function searchRestaurants({ text = '', foodTypeIds = [], locationIds = [], priceLevels = [], page = 0 } = {}) {
  let query = supabase.from('restaurant_cards').select(CARD);
  const trimmed = text.trim();
  if (trimmed) {
    // PostgREST rewrites every * to % before Postgres sees a like/ilike pattern, so a
    // star cannot be escaped there. Text with a star uses the case-insensitive regex
    // operator instead, where escaping does make it literal.
    query = trimmed.includes('*')
      ? query.regexIMatch('name', escapeRegex(trimmed))
      : query.ilike('name', `%${escapeLike(trimmed)}%`);
  }
  if (foodTypeIds.length) query = query.overlaps('food_type_ids', foodTypeIds);
  if (locationIds.length) query = query.overlaps('location_ids', locationIds);
  if (priceLevels.length) query = query.in('price_level', priceLevels);
  const from = page * PAGE_SIZE;
  const restaurants = await run(query.order('name').order('id').range(from, from + PAGE_SIZE - 1));
  return { restaurants, nextPage: restaurants.length === PAGE_SIZE ? page + 1 : null };
}

/** Detail page. Returns null when the place does not exist or is hidden. */
export async function getRestaurant(id) {
  const [restaurant, reviews, stats] = await Promise.all([
    run(supabase.from('restaurants')
      .select('id, name, address, lat, lng, walking_minutes, price_level, halal_status, is_vegetarian, is_vegan, '
        + 'cover_image_path, maps_url, social_links, last_verified, '
        // Name the foreign key: restaurant_locations also links places to locations.
        + 'location:locations!restaurants_location_id_fkey (id, code, name, location_group), '
        + 'food_types:restaurant_food_types (sort_order, food_type:food_types (id, name)), '
        + 'opening_hours (day_of_week, opens_at, closes_at), '
        + 'menu_images (id, image_path, sort_order)')
      .eq('id', id)
      .order('sort_order', { referencedTable: 'food_types' })
      .order('day_of_week', { referencedTable: 'opening_hours' })
      .order('opens_at', { referencedTable: 'opening_hours' })
      .order('sort_order', { referencedTable: 'menu_images' })
      .order('id', { referencedTable: 'menu_images' })
      .maybeSingle()),
    run(supabase.from('reviews').select(REVIEW).eq('restaurant_id', id)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(3)),
    getReviewStats(id),
  ]);
  if (!restaurant) return null;
  return {
    ...restaurant,
    food_types: restaurant.food_types.map(row => row.food_type),
    opening_hours: restaurant.opening_hours.map(({ day_of_week, opens_at, closes_at }) =>
      ({ day: day_of_week, opens: opens_at.slice(0, 5), closes: closes_at.slice(0, 5) })),
    latest_reviews: reviews,
    stats,
  };
}

/** Rating breakdown. A place with no approved reviews gets zeros. */
export async function getReviewStats(id) {
  const row = await run(supabase.from('restaurant_review_stats')
    .select('review_count, rating_avg, count_1, count_2, count_3, count_4, count_5')
    .eq('restaurant_id', id).maybeSingle());
  return row ?? { review_count: 0, rating_avg: null, count_1: 0, count_2: 0, count_3: 0, count_4: 0, count_5: 0 };
}

/** Reviews screen, newest first. page starts at 0. */
export async function getReviews(id, page = 0) {
  const from = page * PAGE_SIZE;
  const reviews = await run(supabase.from('reviews').select(REVIEW).eq('restaurant_id', id)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(from, from + PAGE_SIZE - 1));
  return { reviews, nextPage: reviews.length === PAGE_SIZE ? page + 1 : null };
}

/** Trimmed text from a form field. null and undefined count as empty. */
function reviewText(value) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new ApiError('invalid', 'Something in the form is not valid.');
  return value.trim();
}

/** Review form values, cleaned the same way the database checks them. Throws ApiError('invalid'). */
export function cleanReview(form) {
  try {
    const { restaurantId, username, rating, body } = form ?? {};
    const name = reviewText(username), text = reviewText(body);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError('invalid', 'Pick a rating from 1 to 5.');
    // Count characters (code points), not UTF-16 units, because that is what the database counts.
    if ([...name].length > 30) throw new ApiError('invalid', 'The name can have up to 30 characters.');
    if ([...text].length > 500) throw new ApiError('invalid', 'The review can have up to 500 characters.');
    return { restaurant_id: restaurantId, username: name || null, rating, body: text || null };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Odd values (an object, a symbol) must still leave as an ApiError the screens understand.
    throw new ApiError('invalid', 'Something in the form is not valid.', error);
  }
}

/** Sends a review. It stays hidden until approved, so nothing is read back. */
export async function addReview(form) {
  // No .select(): the new row is not readable yet, and asking for it fails the insert.
  await run(supabase.from('reviews').insert(cleanReview(form)), { writing: true });
}

/** Saved screen. Returns cards in saved order, and the ids the server no longer has. */
export async function getSavedRestaurants(savedIds) {
  if (savedIds.length === 0) return { restaurants: [], missingIds: [] };
  const rows = await run(supabase.from('restaurant_cards').select(CARD).in('id', savedIds));
  const byId = new Map(rows.map(row => [row.id, row]));
  return {
    restaurants: savedIds.filter(id => byId.has(id)).map(id => byId.get(id)),
    missingIds: savedIds.filter(id => !byId.has(id)),
  };
}

/**
 * Fortune cylinder. Returns { status: 'match', restaurant } | { status: 'no_match' } | { status: 'no_saved' }.
 * 'no_saved' makes no request.
 */
export async function rollFortune({ saved = false, savedIds = [], budget = false, campus = false, outside = false } = {}) {
  if (saved && savedIds.length === 0) return { status: 'no_saved' };
  const params = {};
  if (saved) params.p_ids = savedIds;
  if (budget) params.p_max_price = 1;
  if (campus !== outside) params.p_location_groups = campus ? ['kolej', 'fakulti', 'arked'] : ['luar'];
  const rows = await run(supabase.rpc('random_restaurant', params));
  return rows.length ? { status: 'match', restaurant: rows[0] } : { status: 'no_match' };
}

// Storage checks against the running local Supabase project. Run by `npm run test:supabase`
// with VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in the
// environment; it is not part of the Docker contract run, which has no Storage service.
/* global process */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { imageUrl } from '../../src/lib/queries.js'
import { supabase as anon } from '../../src/lib/supabase.js'

const url = process.env.VITE_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// The service role bypasses row level security, so it can set up and clean up fixtures.
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

const FIXTURE = new URL('./fixture.png', import.meta.url)
const PATH = 'restaurants/0/contract-fixture.png'
const BUCKET = 'images'

test('storage: the images bucket is public read and refuses anonymous uploads', async () => {
  const bytes = await readFile(FIXTURE)
  const file = new Blob([bytes], { type: 'image/png' })

  const upload = await admin.storage.from(BUCKET).upload(PATH, file, { contentType: 'image/png', upsert: true })
  assert.equal(upload.error, null, `fixture upload failed: ${upload.error?.message}`)

  try {
    const address = imageUrl(PATH)
    assert.equal(address, `${url}/storage/v1/object/public/${BUCKET}/${PATH}`)

    // Read as anon: no key, no session, the way the app loads a card image.
    const response = await fetch(address)
    assert.equal(response.status, 200, `public read failed with HTTP ${response.status}`)
    assert.match(response.headers.get('content-type') ?? '', /image\/png/)
    assert.ok((await response.arrayBuffer()).byteLength > 0, 'the public file is empty')

    // Write as anon: the bucket has no Storage policies, so this must be refused.
    const refused = await anon.storage.from(BUCKET).upload('restaurants/0/anon-upload.png', file, { contentType: 'image/png' })
    console.log(`    anon upload: error=${refused.error ? `${refused.error.name} ${refused.error.message}` : 'none'}`)
    assert.ok(refused.error, 'an anonymous upload must be refused')

    const stillThere = await fetch(imageUrl('restaurants/0/anon-upload.png'))
    assert.ok([400, 404].includes(stillThere.status),
      `the refused upload must not create a file (HTTP ${stillThere.status})`)
  } finally {
    const removed = await admin.storage.from(BUCKET).remove([PATH, 'restaurants/0/anon-upload.png'])
    assert.equal(removed.error, null, `fixture cleanup failed: ${removed.error?.message}`)
  }
})

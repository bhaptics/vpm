import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import source from '../source.json' with { type: 'json' }

const required = [
  'com.bhaptics.vrchat-avatar',
  'com.bhaptics.vrchat-world',
  'dev.hai-vr.animator-as-code.v1',
  'dev.hai-vr.animator-as-code.v1.vrchat',
]

async function fetchPublished() {
  const response = await fetch(source.url, { cache: 'no-store', signal: AbortSignal.timeout(30000) })
  assert(response.ok, `Cannot read ${source.url}: HTTP ${response.status}`)
  return response.json()
}

function checkListing(listing, label) {
  assert.equal(listing.id, source.id, `${label}: unexpected repository ID`)
  assert.equal(listing.url, source.url, `${label}: unexpected repository URL`)
  for (const id of required) {
    assert(listing.packages?.[id], `${label}: missing required package ${id}`)
  }
  for (const [id, pkg] of Object.entries(listing.packages)) {
    const versions = Object.entries(pkg.versions ?? {})
    assert(versions.length, `${label}: no versions for ${id}`)
    for (const [version, manifest] of versions) {
      const entry = `${label}: ${id}@${version}`
      assert(manifest.name === id && manifest.version === version, `${entry}: manifest mismatch`)
      assert(URL.canParse(manifest.url) && new URL(manifest.url).protocol === 'https:', `${entry}: invalid ZIP URL`)
      assert.match(manifest.zipSHA256, /^[a-f0-9]{64}$/i, `${entry}: invalid zipSHA256`)
    }
  }
}

const [candidatePath, publishedPath] = process.argv.slice(2)
const candidate = JSON.parse(readFileSync(candidatePath, 'utf8'))
checkListing(candidate, 'Build')
const published = publishedPath ? JSON.parse(readFileSync(publishedPath, 'utf8')) : await fetchPublished()
checkListing(published, 'Production')

let preserved = 0
for (const [id, pkg] of Object.entries(published.packages)) {
  for (const version of Object.keys(pkg.versions)) {
    assert(candidate.packages[id]?.versions[version], `Build: missing published version ${id}@${version}`)
    preserved++
  }
}
console.log(`Listing OK: ${required.length} required packages, ${preserved} published versions preserved.`)

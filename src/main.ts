import { url, infoLink } from '../source.json'

interface Manifest {
  name: string
  displayName?: string
  version: string
  description?: string
  url: string
  unity?: string
  author?: { name: string }
  license?: string
  keywords?: string[]
  vpmDependencies?: Record<string, string>
}

interface Listing {
  packages: Record<string, { versions: Record<string, Manifest> }>
}

document.querySelector<HTMLAnchorElement>('#github')!.href = infoLink.url
document.querySelector<HTMLAnchorElement>('#add')!.href =
  'vcc://vpm/addRepo?url=' + encodeURIComponent(url)
document.querySelector('#url')!.textContent = url

const copy = document.querySelector<HTMLButtonElement>('#copy')!
const copyIcon = copy.querySelector('use')!
let reset: number
copy.onclick = async () => {
  const label = copy.querySelector('span')!
  try {
    await navigator.clipboard.writeText(url)
    copyIcon.setAttribute('href', '/phosphor.svg#check')
    label.textContent = 'Copied!'
  } catch {
    document.querySelector<HTMLDetailsElement>('.help')!.open = true
    copyIcon.setAttribute('href', '/phosphor.svg#copy-simple')
    label.textContent = 'Copy below'
  }
  clearTimeout(reset)
  reset = window.setTimeout(() => {
    copyIcon.setAttribute('href', '/phosphor.svg#copy-simple')
    label.textContent = 'Copy URL'
  }, 2000)
}

const search = document.querySelector('input')!
const list = document.querySelector('#packages')!
const official = document.querySelector<HTMLElement>('#official')!
const cards = official.querySelector('.cards')!
const statusText = document.querySelector<HTMLElement>('#status')!
const template = document.querySelector('template')!

function packageRow(pkg: Manifest) {
  const row = template.content.querySelector('article')!.cloneNode(true) as HTMLElement
  row.querySelector('strong')!.textContent = pkg.displayName || pkg.name
  if (pkg.author?.name) row.querySelector('.author')!.textContent = 'by ' + pkg.author.name
  row.querySelector('small')!.textContent = 'v' + pkg.version
  row.querySelector('.description')!.textContent = pkg.description ?? ''
  const download = row.querySelector('a')!
  if (pkg.url?.startsWith('https://')) {
    download.href = pkg.url
    download.setAttribute('aria-label', 'Download ' + (pkg.displayName || pkg.name) + ' ZIP')
  } else download.remove()

  const fields = {
    'Package ID': pkg.name,
    Author: pkg.author?.name,
    Unity: pkg.unity,
    License: pkg.license,
    Keywords: pkg.keywords?.join(', '),
    Dependencies: Object.entries(pkg.vpmDependencies ?? {})
      .map(([name, version]) => name + ' ' + version).join('\n'),
  }
  for (const [key, value] of Object.entries(fields)) {
    if (!value) continue
    const term = document.createElement('dt')
    const definition = document.createElement('dd')
    term.textContent = key
    definition.textContent = value
    row.querySelector('dl')!.append(term, definition)
  }
  return row
}

function versionParts(version: string) {
  return version.split('+')[0].split(/-(.*)/)
}

const numeric = new Intl.Collator('en', { numeric: true })
function stableFirst(a: Manifest, b: Manifest) {
  const [av, ap] = versionParts(a.version)
  const [bv, bp] = versionParts(b.version)
  if (Boolean(ap) !== Boolean(bp)) return ap ? 1 : -1
  return numeric.compare(bv, av) || numeric.compare(bp ?? '', ap ?? '')
}

async function loadPackages() {
  const response = await fetch('./index.json')
  if (!response.ok) throw new Error(response.statusText)
  const listing: Listing = await response.json()
  const packages = Object.values(listing.packages)
    .map(({ versions }) => Object.values(versions).sort(stableFirst)[0])
    .filter(Boolean)

  const guides = document.querySelector<HTMLAnchorElement>('#guides')!
  const officialGuides = {
    'com.bhaptics.vrchat-avatar': {
      path: 'avatar-package-v3/',
      description: 'Add haptic feedback to your VRChat avatar.',
    },
    'com.bhaptics.vrchat-world': {
      path: 'world-package/',
      description: 'Trigger haptic events in your VRChat world.',
    },
  }
  for (const [id, { path, description }] of Object.entries(officialGuides)) {
    const pkg = packages.find(pkg => pkg.name === id)
    if (!pkg) continue
    if (versionParts(pkg.version)[1]) {
      document.querySelector<HTMLElement>('#preview-note')!.hidden = false
    }
    const card = document.createElement('div')
    const title = document.createElement('strong')
    title.textContent = pkg.displayName || pkg.name
    const guide = document.createElement('a')
    guide.href = new URL(path, guides.href).href
    guide.setAttribute('aria-label', 'Setup guide for ' + title.textContent)
    guide.textContent = 'Setup guide'
    const summary = document.createElement('p')
    summary.textContent = description
    card.append(title, guide, summary)
    cards.append(card)
  }
  official.hidden = !cards.childElementCount

  function render() {
    const query = search.value.trim().toLowerCase()
    const matches = packages.filter(pkg =>
      [pkg.name, pkg.displayName].some(name => name?.toLowerCase().includes(query)))
    list.replaceChildren(...matches.map(packageRow))
    document.querySelector('#count')!.textContent = String(matches.length)
    statusText.hidden = matches.length > 0
    statusText.textContent = query ? 'No matching packages.' : 'No packages available.'
  }
  search.oninput = render
  render()
}

loadPackages().catch(() => {
  statusText.textContent = 'Could not load packages. Refresh the page to try again.'
})

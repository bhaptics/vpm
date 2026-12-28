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

const copy = document.querySelector('button')!
let reset: number
copy.onclick = async () => {
  const label = copy.querySelector('span')!
  try {
    await navigator.clipboard.writeText(url)
    label.textContent = 'Copied!'
  } catch {
    document.querySelector<HTMLDetailsElement>('.help')!.open = true
    label.textContent = 'Copy below'
  }
  clearTimeout(reset)
  reset = window.setTimeout(() => label.textContent = 'Copy URL', 2000)
}

const search = document.querySelector('input')!
const list = document.querySelector('#packages')!
const statusText = document.querySelector<HTMLElement>('#status')!
const template = document.querySelector('template')!

function packageRow(pkg: Manifest) {
  const row = template.content.querySelector('article')!.cloneNode(true) as HTMLElement
  row.querySelector('strong')!.textContent = pkg.displayName || pkg.name
  row.querySelector('small')!.textContent = 'v' + pkg.version
  row.querySelector('.description')!.textContent = pkg.description ?? ''
  const download = row.querySelector('a')!
  if (pkg.url?.startsWith('https://')) download.href = pkg.url
  else download.remove()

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

const numeric = new Intl.Collator('en', { numeric: true })
function newestFirst(a: Manifest, b: Manifest) {
  const [av, ap] = a.version.split('+')[0].split(/-(.*)/)
  const [bv, bp] = b.version.split('+')[0].split(/-(.*)/)
  return numeric.compare(bv, av) || (ap && bp ? numeric.compare(bp, ap) : Number(!!ap) - Number(!!bp))
}

async function loadPackages() {
  const response = await fetch('./index.json')
  if (!response.ok) throw new Error(response.statusText)
  const listing: Listing = await response.json()
  const packages = Object.values(listing.packages)
    .map(({ versions }) => Object.values(versions).sort(newestFirst)[0])
    .filter(Boolean)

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

// Static waves of actuator dots, drawn once at high resolution.
const canvas = document.querySelector('canvas')!
canvas.width = 1200
canvas.height = 640
const ctx = canvas.getContext('2d')!
ctx.fillStyle = '#ffd600'
for (let i = 0; i < 96; i++) {
  const x = i / 95
  for (let j = 0; j < 34; j++) {
    const t = j / 33
    const wave = Math.sin(10 * x - 3 * t) * Math.sin(Math.PI * x)
    const y = 310 + (t - .5) * 230 + wave * 175
    ctx.globalAlpha = Math.sin(Math.PI * x) * (.2 + .8 * (1 - t))
    ctx.beginPath()
    ctx.arc(x * 1200, y, 2 + 2 * (1 - t), 0, Math.PI * 2)
    ctx.fill()
  }
}

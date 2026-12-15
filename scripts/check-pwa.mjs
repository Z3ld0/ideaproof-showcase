import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'

const DEFAULT_BASE_PATH = '/herramientas/ideaproof/'
const EXPECTED_NAMES = {
  'en-CA': 'Side project validator by Yediel Cojuc',
  'es-MX': 'Validador de ideas de negocio de Yediel Cojuc',
  'fr-CA': 'Validateur d’idées de projet par Yediel Cojuc',
}
const EXPECTED_ICONS = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-192.png', 192],
  ['icon-maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
]
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function getBasePath() {
  const basePath = process.env.BASE_PATH ?? DEFAULT_BASE_PATH
  const segments = basePath.split('/').filter(Boolean)
  assert(
    basePath.startsWith('/') &&
      basePath.endsWith('/') &&
      !basePath.includes('\\') &&
      !/[?#]/.test(basePath) &&
      !segments.some((segment) => segment === '.' || segment === '..'),
    `BASE_PATH must be an absolute path beginning and ending with /. Received: ${basePath}`,
  )
  return basePath
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await listFiles(fullPath)))
    else if (entry.isFile()) files.push(fullPath)
  }
  return files
}

function toPrecachePath(basePath, relativePath) {
  return `${basePath}${relativePath
    .replace(/\\/g, '/')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`
}

const basePath = getBasePath()
const distRoot = path.join(process.cwd(), 'dist')
const indexPath = path.join(distRoot, 'index.html')
assert(
  (await stat(indexPath).catch(() => null))?.isFile(),
  'dist/index.html is missing.',
)

const indexHtml = await readFile(indexPath, 'utf8')
assert(
  /<link\b(?=[^>]*\bid=["']manifest["'])(?=[^>]*\brel=["']manifest["'])(?=[^>]*\bhref=["'][^"']*manifest\.en-CA\.webmanifest["'])[^>]*>/i.test(
    indexHtml,
  ),
  'dist/index.html must link its fallback EN-CA manifest with id="manifest".',
)
assert(
  /<link\b(?=[^>]*\brel=["']apple-touch-icon["'])(?=[^>]*\bhref=["'][^"']*icons\/apple-touch-icon\.png["'])[^>]*>/i.test(
    indexHtml,
  ),
  'dist/index.html must link icons/apple-touch-icon.png.',
)

for (const [iconName, expectedSize] of EXPECTED_ICONS) {
  const iconPath = path.join(distRoot, 'icons', iconName)
  const bytes = await readFile(iconPath).catch(() => null)
  assert(bytes, `dist/icons/${iconName} is missing.`)
  assert(
    bytes.subarray(0, 8).equals(PNG_SIGNATURE),
    `dist/icons/${iconName} is not a PNG.`,
  )
  assert.equal(
    bytes.readUInt32BE(16),
    expectedSize,
    `dist/icons/${iconName} has the wrong width.`,
  )
  assert.equal(
    bytes.readUInt32BE(20),
    expectedSize,
    `dist/icons/${iconName} has the wrong height.`,
  )
}

for (const [locale, expectedDescription] of Object.entries(EXPECTED_NAMES)) {
  const manifestPath = path.join(distRoot, `manifest.${locale}.webmanifest`)
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  assert.equal(
    manifest.id,
    basePath,
    `${locale} manifest id must equal BASE_PATH.`,
  )
  assert.equal(
    manifest.start_url,
    basePath,
    `${locale} manifest start_url must equal BASE_PATH.`,
  )
  assert.equal(
    manifest.scope,
    basePath,
    `${locale} manifest scope must equal BASE_PATH.`,
  )
  assert.equal(
    manifest.name,
    'IdeaProof',
    `${locale} manifest must keep the IdeaProof name.`,
  )
  assert.equal(
    manifest.short_name,
    'IdeaProof',
    `${locale} manifest must keep the IdeaProof brand.`,
  )
  assert.equal(
    manifest.description,
    expectedDescription,
    `${locale} manifest has the wrong localized description or attribution.`,
  )
  assert.equal(manifest.lang, locale, `${locale} manifest lang is incorrect.`)
  assert.equal(
    manifest.display,
    'standalone',
    `${locale} manifest display must be standalone.`,
  )

  for (const icon of manifest.icons) {
    const iconUrl = new URL(icon.src, 'https://ideaproof.invalid')
    assert.equal(
      iconUrl.origin,
      'https://ideaproof.invalid',
      `${locale} manifest contains an external icon.`,
    )
    assert(
      iconUrl.pathname.startsWith(basePath),
      `${locale} manifest icon escapes BASE_PATH.`,
    )
    assert(
      await stat(
        path.join(distRoot, iconUrl.pathname.slice(basePath.length)),
      ).catch(() => null),
      `${locale} manifest icon ${icon.src} is missing from dist.`,
    )
  }
}

const serviceWorkerPath = path.join(distRoot, 'sw.js')
const serviceWorker = await readFile(serviceWorkerPath, 'utf8').catch(
  () => null,
)
assert(serviceWorker, 'dist/sw.js is missing.')
assert(
  serviceWorker.includes(`const APP_BASE_PATH = ${JSON.stringify(basePath)};`),
  'Service worker scope does not match BASE_PATH.',
)
const baseNamespace = createHash('sha256')
  .update(basePath)
  .digest('hex')
  .slice(0, 12)
assert(
  serviceWorker.includes(
    `const CACHE_PREFIX = ${JSON.stringify(`ideaproof-static-${baseNamespace}-`)};`,
  ),
  'Service worker cache is not namespaced by BASE_PATH.',
)
assert(
  serviceWorker.includes('new URL(url, self.location.origin)'),
  'Service worker must resolve precache paths on its own origin.',
)
assert(
  serviceWorker.includes("{ cache: 'reload' }"),
  'Service worker precache must bypass stale HTTP cache entries.',
)
assert(
  serviceWorker.includes(
    'name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME',
  ),
  'Only superseded builds in this scope may be removed.',
)
assert(
  serviceWorker.includes("request.method !== 'GET'"),
  'Service worker must ignore non-GET requests.',
)
assert(
  serviceWorker.includes('url.origin === self.location.origin'),
  'Service worker must stay on the current origin.',
)
assert(
  serviceWorker.includes('url.pathname.startsWith(APP_BASE_PATH)'),
  'Service worker must stay inside BASE_PATH.',
)
assert(
  serviceWorker.includes("request.mode === 'navigate'"),
  'Service worker must support app-shell navigation offline.',
)

const precacheMatch = serviceWorker.match(/const PRECACHE_URLS = (\[[^\n]*\]);/)
assert(precacheMatch, 'Service worker precache list could not be read.')
const precacheUrls = JSON.parse(precacheMatch[1])
const precachePathSet = new Set()
for (const precacheUrl of precacheUrls) {
  assert.equal(
    typeof precacheUrl,
    'string',
    'Precache URLs must be path strings.',
  )
  assert(
    precacheUrl.startsWith(basePath),
    `Precache URL escapes BASE_PATH: ${precacheUrl}`,
  )
  assert(
    !/[?#]/.test(precacheUrl),
    `Precache URL must not contain query strings or fragments: ${precacheUrl}`,
  )
  const parsedUrl = new URL(precacheUrl, 'https://ideaproof.invalid')
  assert.equal(
    parsedUrl.origin,
    'https://ideaproof.invalid',
    `Precache URL is external: ${precacheUrl}`,
  )
  precachePathSet.add(parsedUrl.pathname)
}

const expectedPrecachePaths = new Set()
for (const filePath of await listFiles(distRoot)) {
  const relativePath = path
    .relative(distRoot, filePath)
    .split(path.sep)
    .join('/')
  if (relativePath === 'sw.js') continue
  expectedPrecachePaths.add(toPrecachePath(basePath, relativePath))
}
expectedPrecachePaths.add(basePath)
for (const expectedPath of expectedPrecachePaths) {
  assert(
    precachePathSet.has(expectedPath),
    `Service worker does not precache ${expectedPath}.`,
  )
}
for (const precachePath of precachePathSet) {
  assert(
    expectedPrecachePaths.has(precachePath),
    `Service worker precaches an unexpected route ${precachePath}.`,
  )
}

console.log(
  `PWA static checks passed for ${basePath}: 3 manifests, 5 PNG icons, ${precachePathSet.size} same-scope entries.`,
)

import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

const DEFAULT_BASE_PATH = '/herramientas/ideaproof/'
const LOCALES = {
  'en-CA': 'Side project validator by Yediel Cojuc',
  'es-MX': 'Validador de ideas de negocio de Yediel Cojuc',
  'fr-CA': 'Validateur d’idées de projet par Yediel Cojuc',
}
const ICON_FILES = [
  ['icon-192.png', 192, 'transparent'],
  ['icon-512.png', 512, 'transparent'],
  ['icon-maskable-192.png', 192, 'black'],
  ['icon-maskable-512.png', 512, 'black'],
  ['apple-touch-icon.png', 180, 'black'],
]

function getBasePath() {
  const basePath = process.env.BASE_PATH ?? DEFAULT_BASE_PATH
  const segments = basePath.split('/').filter(Boolean)
  if (
    !basePath.startsWith('/') ||
    !basePath.endsWith('/') ||
    basePath.includes('\\') ||
    /[?#]/.test(basePath) ||
    segments.some((segment) => segment === '.' || segment === '..')
  ) {
    throw new Error(
      `BASE_PATH must be an absolute path beginning and ending with /. Received: ${basePath}`,
    )
  }
  return basePath
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath)))
    } else if (entry.isFile()) {
      files.push(fullPath)
    }
  }

  return files
}

function encodeRelativePath(relativePath) {
  return relativePath
    .split(path.sep)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

async function writeIcons(markSvg, publicIconDirectory, distIconDirectory) {
  const { default: sharp } = await import('sharp')
  await mkdir(publicIconDirectory, { recursive: true })
  await mkdir(distIconDirectory, { recursive: true })

  for (const [fileName, size, background] of ICON_FILES) {
    let image = sharp(Buffer.from(markSvg)).resize(size, size, {
      fit: 'contain',
    })
    if (background === 'black') {
      image = image.flatten({ background: { r: 0, g: 0, b: 0 } })
    }
    const png = await image.png().toBuffer()
    await writeFile(path.join(publicIconDirectory, fileName), png)
    await writeFile(path.join(distIconDirectory, fileName), png)
  }
}

function createManifest(locale, localizedDescription, basePath) {
  const icons = [
    {
      src: `${basePath}icons/icon-192.png`,
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: `${basePath}icons/icon-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: `${basePath}icons/icon-maskable-192.png`,
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: `${basePath}icons/icon-maskable-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ]

  return {
    id: basePath,
    name: 'IdeaProof',
    short_name: 'IdeaProof',
    description: localizedDescription,
    lang: locale,
    start_url: basePath,
    scope: basePath,
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#ff803e',
    icons,
  }
}

const SERVICE_WORKER_TEMPLATE = `
const CACHE_PREFIX = __CACHE_PREFIX__;
const CACHE_NAME = __CACHE_NAME__;
const APP_BASE_PATH = __APP_BASE_PATH__;
const PRECACHE_URLS = __PRECACHE_URLS__;
const PRECACHE_PATHS = new Set(PRECACHE_URLS.map((url) => new URL(url, self.location.origin).pathname));
const APP_SHELL_URL = new URL(APP_BASE_PATH + 'index.html', self.location.origin).href;

function isInsideApp(url) {
  return url.origin === self.location.origin && url.pathname.startsWith(APP_BASE_PATH);
}

async function findCachedProjectAsset(request) {
  const currentCache = await caches.open(CACHE_NAME);
  return currentCache.match(request, { ignoreSearch: true });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS.map((url) =>
      new Request(new URL(url, self.location.origin), { cache: 'reload' }),
    ));
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const oldVersions = (await caches.keys()).filter(name =>
      name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
    await Promise.all(oldVersions.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'IDEAPROOF_APPLY_UPDATE') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!isInsideApp(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cachedRoute = await findCachedProjectAsset(request);
      if (cachedRoute) return cachedRoute;

      try {
        return await fetch(request);
      } catch {
        return (await findCachedProjectAsset(APP_SHELL_URL)) ?? Response.error();
      }
    })());
    return;
  }

  const staticDestinations = new Set(['script', 'style', 'image', 'font', 'document', 'manifest']);
  if (!staticDestinations.has(request.destination)) return;

  if (!PRECACHE_PATHS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cachedAsset = await findCachedProjectAsset(request);
    if (cachedAsset) return cachedAsset;

    try {
      return await fetch(request);
    } catch {
      return Response.error();
    }
  })());
});
`

const basePath = getBasePath()
const projectRoot = process.cwd()
const publicRoot = path.join(projectRoot, 'public')
const distRoot = path.join(projectRoot, 'dist')
const publicIconDirectory = path.join(publicRoot, 'icons')
const distIconDirectory = path.join(distRoot, 'icons')
const markPath = path.join(publicRoot, 'mark.svg')

if (
  !(await stat(distRoot).catch(() => null)) ||
  !(await stat(path.join(distRoot, 'index.html')).catch(() => null))
) {
  throw new Error(
    'Run scripts/pwa.mjs after vite build. dist/index.html was not found.',
  )
}

const markSvg = await readFile(markPath, 'utf8')
await writeIcons(markSvg, publicIconDirectory, distIconDirectory)

for (const [locale, localizedName] of Object.entries(LOCALES)) {
  const manifest = createManifest(locale, localizedName, basePath)
  await writeFile(
    path.join(distRoot, `manifest.${locale}.webmanifest`),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  )
}

const staticFiles = (await listFiles(distRoot))
  .filter(
    (filePath) =>
      path.relative(distRoot, filePath).split(path.sep).join('/') !== 'sw.js',
  )
  .sort((first, second) => first.localeCompare(second))

if (staticFiles.length === 0)
  throw new Error('No static files were found in dist.')

const precachePaths = new Set()
const precacheUrls = []
for (const filePath of staticFiles) {
  const relativePath = path.relative(distRoot, filePath)
  const encodedPath = encodeRelativePath(relativePath)
  const urlPath = `${basePath}${encodedPath}`
  precachePaths.add(urlPath)
  precacheUrls.push(urlPath)

  if (relativePath.split(path.sep).join('/') === 'index.html') {
    const appRootUrl = basePath
    if (!precachePaths.has(basePath)) {
      precachePaths.add(basePath)
      precacheUrls.push(appRootUrl)
    }
  }
}

const hash = createHash('sha256')
hash.update(basePath)
hash.update(SERVICE_WORKER_TEMPLATE)
for (const filePath of staticFiles) {
  const relativePath = path
    .relative(distRoot, filePath)
    .split(path.sep)
    .join('/')
  hash.update(relativePath)
  hash.update('\0')
  hash.update(await readFile(filePath))
}
const cachePrefix = `ideaproof-static-${createHash('sha256').update(basePath).digest('hex').slice(0, 12)}-`
const cacheName = `${cachePrefix}${hash.digest('hex')}`

const serviceWorker = SERVICE_WORKER_TEMPLATE.replace(
  '__CACHE_PREFIX__',
  JSON.stringify(cachePrefix),
)
  .replace('__CACHE_NAME__', JSON.stringify(cacheName))
  .replace('__APP_BASE_PATH__', JSON.stringify(basePath))
  .replace('__PRECACHE_URLS__', JSON.stringify(precacheUrls))
await writeFile(
  path.join(distRoot, 'sw.js'),
  `${serviceWorker.trim()}\n`,
  'utf8',
)

console.log(
  `Generated PWA assets for ${basePath} with ${staticFiles.length} precached files.`,
)

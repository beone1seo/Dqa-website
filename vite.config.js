import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

/**
 * Production builds must embed the public backend origin. Fails the build (instead of shipping a
 * blank page) when VITE_API_URL is missing, not https, points at localhost, or ends with /api
 * (the client appends /api itself, see src/api/config.js).
 */
function assertProductionApiUrl(mode) {
  const value = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.trim() ?? ''
  const problem = (() => {
    if (!value) return 'is not set'
    let url
    try {
      url = new URL(value)
    } catch {
      return 'is not a valid URL'
    }
    if (url.protocol !== 'https:') return 'must use https://'
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(url.hostname)) return 'must not point to localhost'
    if (/\/api\/?$/.test(url.pathname)) return 'must not end with /api (the client adds it)'
    return null
  })()
  if (problem) {
    throw new Error(
      `[build] VITE_API_URL ${problem}. Production builds need the public backend origin, e.g. VITE_API_URL=https://api.dqaaccounting.com (see .env.production).`,
    )
  }
}

/**
 * robots.txt of the built site, generated at build time so it always names the sitemap of the
 * configured backend: the sitemap is built live by the API (GET <VITE_API_URL>/sitemap.xml) from
 * the services, content pages and SEO settings managed in the Dashboard. A static file in dist/:
 * the hosting rules (public/.htaccess) already serve real files as they are.
 */
function robotsTxt() {
  let apiUrl = ''
  return {
    name: 'dqa-robots-txt',
    apply: 'build',
    configResolved(config) {
      apiUrl = (loadEnv(config.mode, process.cwd(), 'VITE_').VITE_API_URL ?? '').trim().replace(/\/+$/, '')
    },
    generateBundle() {
      const lines = ['User-agent: *', 'Allow: /', 'Disallow: /admin', '']
      if (/^https:\/\//.test(apiUrl)) lines.push(`Sitemap: ${apiUrl}/sitemap.xml`, '')
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: lines.join('\n') })
    },
  }
}

const REDIRECTS_BEGIN = '# BEGIN DQA-REDIRECTS'
const REDIRECTS_END = '# END DQA-REDIRECTS'

/**
 * Server-side 301 redirects of old addresses (a service or page slug changed in the Dashboard).
 * After the build, the managed block of dist/.htaccess (copied from public/.htaccess) is filled with
 * the rules the API generates from its redirect records (GET <VITE_API_URL>/api/redirects/htaccess),
 * so every deployment ships the current rules. Between deployments the API keeps the published file
 * current itself when it may write it (backend WEBSITE_HTACCESS_PATH).
 * Never fails the build: if the API cannot be reached, a warning is printed and the block stays
 * empty (old addresses then still work through the website's own fallback, without a 301).
 */
function redirectRules() {
  let apiUrl = ''
  let outDir = 'dist'
  return {
    name: 'dqa-redirect-rules',
    apply: 'build',
    configResolved(config) {
      apiUrl = (loadEnv(config.mode, process.cwd(), 'VITE_').VITE_API_URL ?? '').trim().replace(/\/+$/, '')
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const file = path.join(outDir, '.htaccess')
      const warn = (reason) => console.warn(`[dqa-redirect-rules] ${reason}: dist/.htaccess keeps an empty redirect block.`)
      let content
      try {
        content = await readFile(file, 'utf8')
      } catch {
        return warn('dist/.htaccess not found')
      }
      const begin = content.indexOf(REDIRECTS_BEGIN)
      const end = content.indexOf(REDIRECTS_END, begin)
      if (begin === -1 || end === -1) return warn('redirect markers missing in public/.htaccess')
      if (!/^https?:\/\//.test(apiUrl)) return warn('VITE_API_URL is not set')

      let block
      try {
        const response = await fetch(`${apiUrl}/api/redirects/htaccess`, { signal: AbortSignal.timeout(15_000) })
        if (!response.ok) return warn(`the API answered ${response.status}`)
        block = (await response.text()).trim()
      } catch (error) {
        return warn(`the API could not be reached (${error?.message ?? error})`)
      }
      if (!block.startsWith(REDIRECTS_BEGIN) || !block.endsWith(REDIRECTS_END)) return warn('unexpected answer from the API')

      const eol = content.includes('\r\n') ? '\r\n' : '\n'
      const next = content.slice(0, begin) + block.replace(/\r?\n/g, eol) + content.slice(end + REDIRECTS_END.length)
      await writeFile(file, next, 'utf8')
      const rules = block.split(/\r?\n/).filter((line) => line.trim().startsWith('RewriteRule')).length
      console.log(`[dqa-redirect-rules] dist/.htaccess: ${rules} redirect rule(s) from the API.`)
    },
  }
}

/**
 * Prerendered article pages (search engines and link previews get each article's metadata and text
 * in the HTML, not only after JavaScript runs). After the build, the API's pages
 * (GET <VITE_API_URL>/api/articles/prerender: head tags + content of the list and of every
 * published article) are inserted into the built dist/index.html and written to
 * dist/prerender/articles.html and dist/prerender/articles/<slug>.html, which public/.htaccess serves
 * for /articles and /articles/<slug>. Between deployments the API keeps the published files current
 * itself when it can reach the website folder.
 * Never fails the build: if the API cannot be reached, a warning is printed and the articles are
 * served by the app as usual (metadata applied in the browser).
 */
function articlePages() {
  let apiUrl = ''
  let outDir = 'dist'
  const SAFE_PATH = /^prerender\/articles(\/[a-z0-9]+(-[a-z0-9]+)*)?\.html$/
  return {
    name: 'dqa-article-pages',
    apply: 'build',
    configResolved(config) {
      apiUrl = (loadEnv(config.mode, process.cwd(), 'VITE_').VITE_API_URL ?? '').trim().replace(/\/+$/, '')
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const warn = (reason) => console.warn(`[dqa-article-pages] ${reason}: no prerendered article pages in dist/.`)
      if (!/^https?:\/\//.test(apiUrl)) return warn('VITE_API_URL is not set')
      let template
      try {
        template = await readFile(path.join(outDir, 'index.html'), 'utf8')
      } catch {
        return warn('dist/index.html not found')
      }
      const root = '<div id="root"></div>'
      if (!template.includes(root) || !/<\/head>/i.test(template)) return warn('unexpected dist/index.html')

      let files
      try {
        const response = await fetch(`${apiUrl}/api/articles/prerender`, { signal: AbortSignal.timeout(30_000) })
        if (!response.ok) return warn(`the API answered ${response.status}`)
        files = (await response.json())?.data?.files
      } catch (error) {
        return warn(`the API could not be reached (${error?.message ?? error})`)
      }
      if (!Array.isArray(files)) return warn('unexpected answer from the API')

      const base = template.replace(/<title>[\s\S]*?<\/title>\s*/i, '')
      let written = 0
      for (const file of files) {
        if (!file || !SAFE_PATH.test(file.path) || typeof file.head !== 'string' || typeof file.body !== 'string') continue
        // Function replacers: "$&", "$'"... in article text must stay literal.
        const html = base.replace(/<\/head>/i, () => `    ${file.head}\n  </head>`).replace(root, () => `<div id="root">${file.body}</div>`)
        const target = path.join(outDir, ...file.path.split('/'))
        await mkdir(path.dirname(target), { recursive: true })
        await writeFile(target, html, 'utf8')
        written += 1
      }
      console.log(`[dqa-article-pages] ${written} prerendered page(s) in dist/prerender/.`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') assertProductionApiUrl(mode)

  return {
    plugins: [
      react(),
      tailwindcss(),
      babel({ presets: [reactCompilerPreset()] }),
      robotsTxt(),
      redirectRules(),
      articlePages(),
    ],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      // No public source maps: they would publish the original source code.
      sourcemap: false,
    },
  }
})

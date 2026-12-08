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

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') assertProductionApiUrl(mode)

  return {
    plugins: [
      react(),
      tailwindcss(),
      babel({ presets: [reactCompilerPreset()] })
    ],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      // No public source maps: they would publish the original source code.
      sourcemap: false,
    },
  }
})

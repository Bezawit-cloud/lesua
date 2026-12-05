import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode, command }) => {
  // A stray NODE_ENV=development in the shared .env (easy to inherit from an
  // older .env.example) makes Vite produce a development build even for
  // `vite build`. That sets import.meta.env.PROD to false and tree-shakes out
  // the service-worker registration, silently breaking offline support. Pin
  // builds to production here so a local .env cannot regress it.
  if (command === 'build') {
    process.env.NODE_ENV = 'production'
  }

  // The repo-root .env is the single source for both apps.
  const env = loadEnv(mode, '../..', '')
  const tunnelHost = env.TUNNEL_HOST?.trim()
  const apiTarget = env.API_PROXY_TARGET?.trim() || 'http://127.0.0.1:8787'

  return {
    envDir: '../..',
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      // Add the cloudflared hostname through TUNNEL_HOST. Never hard-code one.
      allowedHosts: tunnelHost ? [tunnelHost] : undefined,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/health': { target: apiTarget, changeOrigin: true },
        '/reports': { target: apiTarget, changeOrigin: true },
        '/providers': { target: apiTarget, changeOrigin: true },
        '/assistant': { target: apiTarget, changeOrigin: true },
        // Only the admin API paths are proxied. `/admin` itself stays the SPA.
        '/admin/login': { target: apiTarget, changeOrigin: true },
        '/admin/logout': { target: apiTarget, changeOrigin: true },
        '/admin/referrals': { target: apiTarget, changeOrigin: true },
        '/admin/flags': { target: apiTarget, changeOrigin: true },
        '/admin/opportunity-submissions': { target: apiTarget, changeOrigin: true },
        '/admin/opportunities': { target: apiTarget, changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      include: ['src/**/*.test.{ts,tsx}'],
    },
  }
})

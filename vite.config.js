import { defineConfig } from 'vite'

export default defineConfig({
  appType: 'mpa',
  server: {
    open: false,
  },
  build: {
    rollupOptions: {
      input: {
        index: '/index.html',
        auth: '/auth.html',
        dashboard: '/dashboard.html',
        farms: '/farms.html',
        monitoring: '/monitoring.html',
        analysis: '/analysis.html',
        alerts: '/alerts.html',
        reports: '/reports.html',
        settings: '/settings.html',
      },
    },
  },
})

import { serve } from '@hono/node-server'
import { createApp } from './app.js'
import { assertStartupConfig, config } from './config.js'

// Fail before binding the port when a production secret is missing.
assertStartupConfig()

const app = createApp()

serve(
  {
    fetch: app.fetch,
    port: config.port,
  },
  (info) => {
    // No secrets and no request data here.
    console.log(`lesua api listening on http://127.0.0.1:${info.port} (${config.nodeEnv})`)
  },
)

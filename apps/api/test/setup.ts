// Set before any test module imports config. dotenv does not override
// variables that are already present, so these win over the developer .env.
process.env.AI_PROVIDER = 'mock'
process.env.LIVE_AI = 'false'

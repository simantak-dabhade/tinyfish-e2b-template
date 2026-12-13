import { Sandbox, Secret } from 'e2b'

// Name of the E2B Secret that holds the TinyFish API key.
export const TINYFISH_SECRET = 'tinyfish-api-key'

// Every TinyFish product authenticates with an X-API-Key header on one of
// these hosts. (TinyBrowser's CDP connection goes to a per-session URL that
// carries no key, so it needs no rule.)
const TINYFISH_HOSTS = [
  'agent.tinyfish.ai', // TinyAgent, TinyResearch, MCP
  'api.search.tinyfish.ai',
  'api.fetch.tinyfish.ai',
  'api.browser.tinyfish.ai',
]

type Options = {
  template?: string
  timeoutMs?: number
  // 'secret' (default): the key stays in E2B and is added to requests outside
  // the sandbox. Code in the sandbox only ever sees the word "placeholder".
  // 'env': the key is passed into the sandbox as an environment variable.
  keyMode?: 'secret' | 'env'
  envs?: Record<string, string>
}

export async function createTinyFishSandbox(opts: Options = {}) {
  const { template = 'tinyfish-dev', timeoutMs = 10 * 60_000, keyMode = 'secret', envs = {} } = opts

  if (keyMode === 'env') {
    const key = process.env.TINYFISH_API_KEY
    if (!key) throw new Error('TINYFISH_API_KEY is not set')
    return Sandbox.create(template, { timeoutMs, envs: { TINYFISH_API_KEY: key, ...envs } })
  }

  return Sandbox.create(template, {
    timeoutMs,
    // The CLI and SDKs refuse to start without the variable, so give them a
    // placeholder. E2B replaces the header with the real key on the way out.
    envs: { TINYFISH_API_KEY: 'placeholder', ...envs },
    network: {
      rules: Object.fromEntries(
        TINYFISH_HOSTS.map((host) => [
          host,
          [{ transform: { headers: { 'X-API-Key': Secret.fill(TINYFISH_SECRET) } } }],
        ])
      ),
    },
  })
}

// One-time setup: copy TINYFISH_API_KEY from .env into an E2B Secret.
export async function ensureTinyFishSecret() {
  if (await Secret.exists(TINYFISH_SECRET)) return 'exists'
  const key = process.env.TINYFISH_API_KEY
  if (!key) throw new Error('TINYFISH_API_KEY is not set, cannot create the secret')
  await Secret.create(TINYFISH_SECRET, key)
  return 'created'
}

import { Template } from 'e2b'

// Pinned so a rebuild gives the same sandbox. Bump deliberately.
const TINYFISH_CLI = '0.59.0'
const TINYFISH_SDK = '0.11.1'

type Builder = ReturnType<ReturnType<typeof Template>['fromBaseImage']>

// The TinyFish layers, shared by every variant. They need Node, npm, Python 3.11+
// and pip in the base. No Chromium is installed anywhere: TinyFish's browsers
// run in its cloud and the sandbox only makes HTTPS calls.
function addTinyFish(base: Builder): Builder {
  return (
    base
      // 1. CLI: `tinyfish search query`, `tinyfish fetch content get`,
      //    `tinyfish agent run`, `tinyfish browser session create`
      .runCmd(`npm install -g @tiny-fish/cli@${TINYFISH_CLI}`, { user: 'root' })

      // 2. Python SDK, importable from any script. playwright is the client
      //    library only (no browser download), for driving TinyBrowser over CDP.
      //    anthropic and openai are there so a script can run its own agent loop.
      .runCmd(
        `pip install --break-system-packages tinyfish==${TINYFISH_SDK} playwright anthropic openai`,
        { user: 'root' }
      )

      // 3. TypeScript SDK in /home/user/node_modules, so any script under
      //    /home/user can `import { TinyFish } from '@tiny-fish/sdk'`.
      .setWorkdir('/home/user')
      .runCmd(
        `npm install --no-fund --no-audit @tiny-fish/sdk@${TINYFISH_SDK} playwright-core @anthropic-ai/sdk openai`
      )

      // 4. Make Node and Python trust the sandbox's system CA bundle. E2B's
      //    egress proxy needs this when it injects the key as a Secret, and it
      //    is harmless otherwise. profile.d is read by every sandbox command.
      .runCmd(
        `printf 'export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt\\nexport SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt\\nexport REQUESTS_CA_BUNDLE=/etc/ssl/certs/ca-certificates.crt\\n' > /etc/profile.d/e2b-ca.sh`,
        { user: 'root' }
      )

      // 5. Instructions for whatever agent runs in /home/user (Codex, OpenCode
      //    and others read AGENTS.md), and runnable examples.
      .copy('sandbox/AGENTS.md', '/home/user/AGENTS.md')
      .copy('sandbox/examples/', '/home/user/tinyfish-examples/')
  )
}

// `tinyfish`: no agent inside. Debian 12, Node 24, Python 3.11 and the
// TinyFish tools. Use it from your own agent loop or your own code.
export const tinyfish = addTinyFish(
  Template()
    .fromNodeImage('24')
    .aptInstall(['python3', 'python3-pip', 'curl', 'git', 'ca-certificates'])
)

// `tinyfish-claude`: E2B's prebuilt Claude Code template (Ubuntu 24.04,
// Node 22, Python 3.12) with the same TinyFish layers, plus:
export const tinyfishClaude = addTinyFish(Template().fromTemplate('claude'))
  // the TinyFish MCP server registered with Claude Code. The key is read from
  // TINYFISH_API_KEY when Claude Code starts, so none is baked in here.
  .runCmd(
    `claude mcp add --scope user --transport http tinyfish https://agent.tinyfish.ai/mcp --header 'X-API-Key: \${TINYFISH_API_KEY}'`
  )
  // and the same instructions where Claude Code reads them on every run.
  .copy('sandbox/AGENTS.md', '/home/user/.claude/CLAUDE.md')

export const variants = {
  tinyfish: { template: tinyfish, cpuCount: 2, memoryMB: 2048 },
  'tinyfish-claude': { template: tinyfishClaude, cpuCount: 2, memoryMB: 2048 },
} as const

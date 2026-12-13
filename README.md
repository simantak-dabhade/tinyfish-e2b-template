# TinyFish sandbox template for E2B

An [E2B](https://e2b.dev) sandbox template that gives an agent the live web through [TinyFish](https://tinyfish.ai): search, page reading, a web agent that completes tasks from a plain-English goal, and a remote browser. Nothing runs a browser inside the sandbox, so it boots in about a second.

It starts from E2B's prebuilt `claude` template (Ubuntu 24.04, Node 22, Python 3.12, Claude Code) and adds TinyFish on top.

> Status: working prototype. The template is not published yet, so build it into your own E2B project first (about a minute, see [Build and try it](#build-and-try-it)).

## What you can do in the sandbox

| Call | What comes back |
| - | - |
| `tinyfish search query "<query>"` | Ranked web results as JSON |
| `tinyfish fetch content get <url>` | The page's content as clean Markdown |
| `tinyfish agent run "<goal>" --url <url> --sync` | TinyFish's web agent works the site and returns structured JSON |
| `tinyfish browser session create --url <url>` | A remote browser to drive with your own Playwright code |
| `claude -p "<task>"` | Claude Code, which picks from the above by itself |

## What's inside

| Layer | What it gives you |
| - | - |
| TinyFish CLI (`tinyfish`) | Search, fetch and agent runs from any shell command |
| Python SDK (`tinyfish`) | `from tinyfish import TinyFish` in any script |
| TypeScript SDK (`@tiny-fish/sdk`) | Importable from any script under `/home/user` |
| Playwright client libraries (Python `playwright`, Node `playwright-core`) | For driving a TinyBrowser session over CDP with your own code. No Chromium is installed |
| Claude Code, with the TinyFish MCP server registered | A coding agent that has TinyFish tools with no setup |
| `anthropic` and `openai` SDKs (Python and Node) | For scripts that run their own agent loop |
| `~/.claude/CLAUDE.md` and `~/AGENTS.md` | Tell the agent which TinyFish tool fits which job |
| `~/tinyfish-examples/` | Four short runnable scripts: search, search then fetch, agent, browser |

The template contains no API keys. Each user passes their own when they create a sandbox.

## Use it

Store your TinyFish key once as an E2B Secret named `tinyfish-api-key` (E2B Console, or `Secret.create`). E2B adds it to requests to TinyFish outside the sandbox, so code in the sandbox only sees the word `placeholder`.

```ts
import { Sandbox, Secret } from 'e2b'

const tinyfish = { transform: { headers: { 'X-API-Key': Secret.fill('tinyfish-api-key') } } }

const sandbox = await Sandbox.create('tinyfish', {
  envs: { TINYFISH_API_KEY: 'placeholder' },
  network: {
    rules: {
      'agent.tinyfish.ai': [tinyfish],
      'api.search.tinyfish.ai': [tinyfish],
      'api.fetch.tinyfish.ai': [tinyfish],
      'api.browser.tinyfish.ai': [tinyfish],
    },
  },
})

// Plain commands
await sandbox.commands.run('tinyfish search query "best pho in Saigon"')

// One goal, structured data back
await sandbox.commands.run(
  'tinyfish agent run "Extract every plan and its price" --url linear.app/pricing --sync'
)

// A coding agent with web access (also needs an Anthropic key)
await sandbox.commands.run(
  `claude --dangerously-skip-permissions -p "Compare pricing for Linear and Jira"`,
  { timeoutMs: 0 }
)
```

`sandbox.ts` wraps this as `createTinyFishSandbox()`. Pass `keyMode: 'env'` to skip Secrets and hand the key to the sandbox as an environment variable instead.

## Build and try it

```bash
cp .env.example .env   # E2B_API_KEY, TINYFISH_API_KEY, and ANTHROPIC_API_KEY for Claude Code
npm install
npm run build:dev      # builds tinyfish-dev; npm run build:prod builds tinyfish
```

```bash
# Full tour: search, fetch, agent, browser, then Claude Code if a key is set
npm run demo

# Run any one command in a fresh sandbox
npm run demo -- 'tinyfish search query "best pho in Saigon" --pretty'

# Give Claude Code a task
npm run demo -- --ask "Find Linear's pricing plans and save them to pricing.md"
```

Add `--template tinyfish` to use the production template, or `--env` to pass the key as an environment variable. The first run copies `TINYFISH_API_KEY` from `.env` into the `tinyfish-api-key` Secret.

To let other E2B projects use the template, run `e2b template publish tinyfish`; they then reference it as `<project-slug>/tinyfish`.

## Files

- `template.ts` - the template definition
- `sandbox.ts` - creates a sandbox from the template with the Secret rules
- `sandbox/CLAUDE.md` - agent instructions copied into the sandbox
- `sandbox/examples/` - example scripts copied into the sandbox
- `build.dev.ts`, `build.prod.ts` - build scripts
- `run.ts` - the demo

## Tested

Run from inside a sandbox built from this template, with the TinyFish key held as an E2B Secret:

- Search and fetch from the CLI, the Python SDK and the TypeScript SDK
- A TinyAgent run returning structured JSON
- A TinyBrowser session driven by Playwright, with a screenshot saved in the sandbox
- Claude Code reporting the TinyFish MCP server as connected

## Known gaps

- Claude Code completing a full task with TinyFish has not been run end to end yet.
- The TinyFish CLI declares Node 24 or newer; the base template has Node 22. It installs with a warning, and the search, fetch, agent and browser commands all work.
- The template is not published, and its final name is undecided.

# TinyFish sandbox templates for E2B

[E2B](https://e2b.dev) sandbox templates that give an agent the live web through [TinyFish](https://tinyfish.ai): search, page reading, a web agent that completes tasks from a plain-English goal, and a remote browser. Nothing runs a browser inside the sandbox, so it boots in about a second.

There are two, built from the same definition:

| Template | Built on | Agent inside | Use it when |
| - | - | - | - |
| `tinyfish` | Debian 12, Node 24, Python 3.11 | None | You have your own agent loop or your own code and want the web tools in the sandbox |
| `tinyfish-claude` | E2B's prebuilt `claude` template (Ubuntu 24.04, Node 22, Python 3.12) | Claude Code, with TinyFish connected | You want an agent in the sandbox that can use the web out of the box |

> Status: working prototype. The templates are not published yet, so build them into your own E2B project first (about a minute each, see [Build and try it](#build-and-try-it)).

## What you can do in the sandbox

| Call | What comes back |
| - | - |
| `tinyfish search query "<query>"` | Ranked web results as JSON |
| `tinyfish fetch content get <url>` | The page's content as clean Markdown |
| `tinyfish agent run "<goal>" --url <url> --sync` | TinyFish's web agent works the site and returns structured JSON |
| `tinyfish browser session create --url <url>` | A remote browser to drive with your own Playwright code |
| `claude -p "<task>"` (`tinyfish-claude` only) | Claude Code, which picks from the above by itself |

## What's inside

Both templates:

| Layer | What it gives you |
| - | - |
| TinyFish CLI (`tinyfish`) | Search, fetch, agent runs and browser sessions from any shell command |
| Python SDK (`tinyfish`) | `from tinyfish import TinyFish` in any script |
| TypeScript SDK (`@tiny-fish/sdk`) | Importable from any script under `/home/user` |
| Playwright client libraries (Python `playwright`, Node `playwright-core`) | For driving a TinyBrowser session over CDP with your own code. No Chromium is installed |
| `anthropic` and `openai` SDKs (Python and Node) | For scripts that run their own agent loop |
| `~/AGENTS.md` | Tells an agent which TinyFish tool fits which job |
| `~/tinyfish-examples/` | Four short runnable scripts: search, search then fetch, agent, browser |

`tinyfish-claude` adds:

| Layer | What it gives you |
| - | - |
| Claude Code | A coding agent in the sandbox |
| TinyFish MCP server, registered with Claude Code | TinyFish tools available to it with no setup |
| `~/.claude/CLAUDE.md` | The same instructions, where Claude Code reads them on every run |

Neither template contains an API key. Each user supplies their own when they create a sandbox.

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

// Tools your own agent loop can call
await sandbox.commands.run('tinyfish search query "best pho in Saigon"')

// One goal, structured data back
await sandbox.commands.run(
  'tinyfish agent run "Extract every plan and its price" --url linear.app/pricing --sync'
)

// Code your model wrote, using the preinstalled SDK
await sandbox.commands.run('python3 my_scraper.py')
```

With `tinyfish-claude`, the same sandbox can also run an agent (this needs an Anthropic key as well):

```ts
await sandbox.commands.run(
  `claude --dangerously-skip-permissions -p "Compare pricing for Linear and Jira"`,
  { timeoutMs: 0 }
)
```

`sandbox.ts` wraps the setup as `createTinyFishSandbox()`. Pass `keyMode: 'env'` to skip Secrets and hand the key to the sandbox as an environment variable instead.

## Build and try it

```bash
cp .env.example .env   # E2B_API_KEY, TINYFISH_API_KEY, and ANTHROPIC_API_KEY for Claude Code
npm install
npm run build:dev      # builds tinyfish-dev and tinyfish-claude-dev
npm run build:prod     # builds tinyfish and tinyfish-claude
```

Add a name to build one only, for example `npm run build:dev -- tinyfish`.

```bash
# Full tour on tinyfish-dev: search, fetch, agent, browser
npm run demo

# Run any one command in a fresh sandbox
npm run demo -- 'tinyfish search query "best pho in Saigon" --pretty'

# Give Claude Code a task (uses tinyfish-claude-dev)
npm run demo -- --ask "Find Linear's pricing plans and save them to pricing.md"
```

Add `--template <name>` to pick a template, or `--env` to pass the key as an environment variable. The first run copies `TINYFISH_API_KEY` from `.env` into the `tinyfish-api-key` Secret.

To let other E2B projects use a template, run `e2b template publish <name>`; they then reference it as `<project-slug>/<name>`.

## Files

- `template.ts` - both template definitions and the layers they share
- `build.ts` - build script
- `sandbox.ts` - creates a sandbox from a template with the Secret rules
- `sandbox/AGENTS.md` - agent instructions copied into the sandbox
- `sandbox/examples/` - example scripts copied into the sandbox
- `run.ts` - the demo

## Tested

Run from inside sandboxes built from these templates, with the TinyFish key held as an E2B Secret:

- Search and fetch from the CLI, the Python SDK and the TypeScript SDK (both templates)
- A TinyAgent run returning structured JSON (both templates)
- A TinyBrowser session driven by Playwright, with a screenshot saved in the sandbox (`tinyfish`)
- Claude Code reporting the TinyFish MCP server as connected (`tinyfish-claude`)

## Known gaps

- Claude Code completing a full task with TinyFish has not been run end to end yet.
- In `tinyfish-claude`, the TinyFish CLI declares Node 24 or newer and the base has Node 22. It installs with a warning, and the commands tested work. `tinyfish` runs Node 24.
- The templates are not published, and their final names are undecided.

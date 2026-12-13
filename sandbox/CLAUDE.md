# Web access in this sandbox

This sandbox has TinyFish installed. Use it for anything that needs the live web. There is no local browser; do not try to install Chromium or Playwright browsers.

## Pick the tool by the job

| Job | Use |
| - | - |
| Find pages for a query | `tinyfish search query "<query>"` |
| Read a page you have the URL for | `tinyfish fetch content get <url> [<url> ...]` |
| Do something on a site: click, fill a form, paginate, extract data behind navigation | `tinyfish agent run "<goal>" --url <url> --sync` |
| Control a browser step by step with your own Playwright code (screenshots, exact selectors, testing a web app) | TinyBrowser: `tinyfish browser session create --url <url>`, then connect Playwright to the returned `cdp_url` |

Search and fetch are fast (seconds) and free within a daily allowance. Agent runs take 15 to 60 seconds and cost money per step, so use search or fetch whenever they are enough.

Search, fetch, agent and browser are also available as MCP tools under the `tinyfish` server, and as SDKs:

- Python: `from tinyfish import TinyFish`
- TypeScript (any script under `/home/user`): `import { TinyFish } from '@tiny-fish/sdk'`

Runnable examples are in `/home/user/tinyfish-examples/`.

## Using the browser directly

Prefer `tinyfish agent run` when a plain-English goal is enough. Use TinyBrowser only when you need exact control.

- Playwright is installed as a client only: Python `playwright` and Node `playwright-core`. Connect with `chromium.connect_over_cdp(cdp_url)` (Python) or `chromium.connectOverCDP(cdp_url)` (Node). Never run `playwright install`.
- Creating a session takes 10 to 30 seconds. Wait for `domcontentloaded` before touching the page.
- Sessions bill per minute until they end. Always end one when done: `tinyfish browser session close <session_id>`.
- To test an app running in this sandbox, give the browser the sandbox's public URL, not `localhost`: the browser is not on this machine.
- Full example: `/home/user/tinyfish-examples/browser_playwright.py`.

## Rules that save failed runs

- CLI output is JSON on stdout. Add `--pretty` only when a person will read it.
- Write agent goals with the exact fields you want and a stopping condition, e.g. "Extract the name and monthly price of every plan. Return JSON. Stop after the pricing table."
- For a fixed result shape, pass `--output-schema '<json schema>'`.
- A run with status `COMPLETED` only means the agent finished. Read the result and check it is the data you asked for, not a captcha or access-denied page.
- If a site blocks the run, retry once with `--browser-profile stealth`.
- Authentication comes from `TINYFISH_API_KEY`. If a call returns 401, the key was not provided to this sandbox; say so instead of retrying.

import 'dotenv/config'
import { createTinyFishSandbox, ensureTinyFishSecret } from './sandbox'

// Full tour:    npm run demo
// One command:  npm run demo -- 'tinyfish search query "best pho in Saigon" --pretty'
// Options:      --template tinyfish   use the production template (default tinyfish-dev)
//               --env                 pass the key as an env var instead of an E2B Secret
const args = process.argv.slice(2)
const value = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)

const template = value('--template') ?? 'tinyfish-dev'
const keyMode = args.includes('--env') ? 'env' : 'secret'
const command = args.find((a) => !a.startsWith('--') && a !== value('--template'))

if (keyMode === 'secret') await ensureTinyFishSecret()

const t0 = Date.now()
const sandbox = await createTinyFishSandbox({ template, keyMode })
console.log(`Sandbox ${sandbox.sandboxId} from "${template}" ready in ${Date.now() - t0} ms (key: ${keyMode})`)

async function step(title: string, cmd: string) {
  console.log(`\n== ${title}\n$ ${cmd}`)
  try {
    await sandbox.commands.run(cmd, {
      cwd: '/home/user',
      timeoutMs: 300_000,
      onStdout: (d) => void process.stdout.write(d),
      onStderr: (d) => void process.stderr.write(d),
    })
  } catch (err: any) {
    console.log(`(exit ${err.exitCode ?? '?'})`)
  }
}

try {
  if (command) {
    await step('Your command', command)
  } else {
    await step('What the sandbox can see of the key', 'echo "TINYFISH_API_KEY=$TINYFISH_API_KEY"')
    await step('Search', 'tinyfish search query "E2B sandbox templates" --pretty | head -12')
    await step('Search then fetch, from Python', 'python3 tinyfish-examples/search_then_fetch.py "TinyFish web agent" | head -30')
    await step(
      'Agent: one goal, structured data back',
      'tinyfish agent run "Extract the first 5 product names and prices. Return as JSON." --url https://scrapeme.live/shop --sync'
    )
    await step('Browser: your own Playwright code on a TinyFish browser', 'python3 tinyfish-examples/browser_playwright.py')
  }
} finally {
  await sandbox.kill()
  console.log('\nSandbox killed')
}

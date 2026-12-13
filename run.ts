import 'dotenv/config'
import { createTinyFishSandbox, ensureTinyFishSecret } from './sandbox'

// Full tour:        npm run demo
// One command:      npm run demo -- 'tinyfish search query "best pho in Saigon" --pretty'
// Ask Claude Code:  npm run demo -- --ask "Find Linear's pricing plans and save them to pricing.md"
// Options:          --template <name>     tinyfish, tinyfish-claude, or their -dev builds
//                                         (default tinyfish-dev; tinyfish-claude-dev with --ask)
//                   --env                 pass the key as an env var instead of an E2B Secret
const args = process.argv.slice(2)
const flag = (name: string) => args.includes(name)
const value = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)

const ask = value('--ask')
const template = value('--template') ?? (ask ? 'tinyfish-claude-dev' : 'tinyfish-dev')
const hasClaude = template.includes('claude')
const keyMode = flag('--env') ? 'env' : 'secret'
const skip = new Set([value('--template'), ask])
const command = args.find((a) => !a.startsWith('--') && !skip.has(a))
const anthropicKey = process.env.ANTHROPIC_API_KEY

if (keyMode === 'secret') await ensureTinyFishSecret()

const t0 = Date.now()
const sandbox = await createTinyFishSandbox({
  template,
  keyMode,
  envs: anthropicKey ? { ANTHROPIC_API_KEY: anthropicKey } : {},
})
console.log(`Sandbox ${sandbox.sandboxId} from "${template}" ready in ${Date.now() - t0} ms (key: ${keyMode})`)

async function step(title: string, cmd: string, timeoutMs = 300_000) {
  console.log(`\n== ${title}\n$ ${cmd}`)
  try {
    await sandbox.commands.run(cmd, {
      cwd: '/home/user',
      timeoutMs,
      onStdout: (d) => void process.stdout.write(d),
      onStderr: (d) => void process.stderr.write(d),
    })
  } catch (err: any) {
    console.log(`(exit ${err.exitCode ?? '?'})`)
  }
}

// timeoutMs 0: agent runs take minutes and the SDK default is 60 s.
const claude = (prompt: string) =>
  step('Claude Code with TinyFish', `claude --dangerously-skip-permissions -p ${JSON.stringify(prompt)}`, 0)

try {
  if (command) {
    await step('Your command', command)
  } else if (ask) {
    if (!hasClaude) throw new Error('--ask needs a tinyfish-claude template')
    if (!anthropicKey) throw new Error('--ask needs ANTHROPIC_API_KEY in .env')
    await claude(ask)
  } else {
    await step('What the sandbox can see of the key', 'echo "TINYFISH_API_KEY=$TINYFISH_API_KEY"')
    await step('Search', 'tinyfish search query "E2B sandbox templates" --pretty | head -12')
    await step('Search then fetch, from Python', 'python3 tinyfish-examples/search_then_fetch.py "TinyFish web agent" | head -30')
    await step(
      'Agent: one goal, structured data back',
      'tinyfish agent run "Extract the first 5 product names and prices. Return as JSON." --url https://scrapeme.live/shop --sync'
    )
    await step('Browser: your own Playwright code on a TinyFish browser', 'python3 tinyfish-examples/browser_playwright.py')
    if (!hasClaude) {
      console.log('\nNo agent in this template. Use --template tinyfish-claude-dev for the Claude Code step.')
    } else if (anthropicKey) {
      await claude(
        'Use TinyFish to find the current pricing plans for Linear (linear.app). Write them to /home/user/pricing.md as a table of plan name and monthly price, then print the file.'
      )
    } else {
      console.log('\nANTHROPIC_API_KEY is not set in .env, so the Claude Code step was skipped.')
    }
  }
} finally {
  await sandbox.kill()
  console.log('\nSandbox killed')
}

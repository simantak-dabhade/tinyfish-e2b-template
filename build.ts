import 'dotenv/config'
import { Template, defaultBuildLogger } from 'e2b'
import { variants } from './template'

// npm run build:dev                    builds tinyfish-dev and tinyfish-claude-dev
// npm run build:prod                   builds tinyfish and tinyfish-claude
// npm run build:dev -- tinyfish        builds only that variant
const [env = 'dev', only] = process.argv.slice(2)
const suffix = env === 'prod' ? '' : '-dev'

for (const [name, v] of Object.entries(variants)) {
  if (only && only !== name) continue
  const info = await Template.build(v.template, `${name}${suffix}`, {
    cpuCount: v.cpuCount,
    memoryMB: v.memoryMB,
    onBuildLogs: defaultBuildLogger(),
  })
  console.log('Built', info.name, info.templateId)
}

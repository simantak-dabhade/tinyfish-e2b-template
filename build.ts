import 'dotenv/config'
import { Template, defaultBuildLogger } from 'e2b'
import { template } from './template'

// npm run build:dev    builds tinyfish-dev
// npm run build:prod   builds tinyfish
const name = process.argv[2] === 'prod' ? 'tinyfish' : 'tinyfish-dev'

const info = await Template.build(template, name, {
  cpuCount: 2,
  memoryMB: 2048,
  onBuildLogs: defaultBuildLogger(),
})
console.log('Built', info.name, info.templateId)

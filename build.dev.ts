import 'dotenv/config'
import { Template, defaultBuildLogger } from 'e2b'
import { template } from './template'

const info = await Template.build(template, 'tinyfish-dev', {
  cpuCount: 2,
  memoryMB: 2048,
  onBuildLogs: defaultBuildLogger(),
})
console.log('Built', info)

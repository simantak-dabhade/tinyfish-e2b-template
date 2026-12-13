// Search the web from TypeScript/JavaScript.
// Usage: node search.mjs "your query"
import { TinyFish } from '@tiny-fish/sdk'

const query = process.argv[2] ?? 'what is an AI agent sandbox'
const client = new TinyFish() // reads TINYFISH_API_KEY

const response = await client.search.query({ query })
for (const r of response.results.slice(0, 5)) {
  console.log(`${r.position}. ${r.title}\n   ${r.url}`)
}

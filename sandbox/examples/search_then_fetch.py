"""Find pages with TinySearch, then read the top results with TinyFetch.

Usage: python3 search_then_fetch.py "your query"
"""
import sys

from tinyfish import TinyFish

query = sys.argv[1] if len(sys.argv) > 1 else "what is an AI agent sandbox"
client = TinyFish()  # reads TINYFISH_API_KEY

search = client.search.query(query=query)
for r in search.results[:5]:
    print(f"{r.position}. {r.title}\n   {r.url}")

top_urls = [r.url for r in search.results[:2]]
pages = client.fetch.get_contents(urls=top_urls)
for page in pages.results:
    print(f"\n=== {page.title} ({page.url})")
    print(page.text[:600])
for err in pages.errors:
    print("fetch error:", err)

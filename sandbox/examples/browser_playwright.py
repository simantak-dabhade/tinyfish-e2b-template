"""Drive a TinyBrowser session yourself with Playwright.

The browser runs in TinyFish's cloud; this script connects to it over CDP.
No local Chromium is needed, so never run `playwright install`.

Usage: python3 browser_playwright.py [url]
"""
import os
import sys

import httpx
from playwright.sync_api import sync_playwright
from tinyfish import TinyFish

url = sys.argv[1] if len(sys.argv) > 1 else "https://scrapeme.live/shop"
client = TinyFish()  # reads TINYFISH_API_KEY

# Creation takes 10 to 30 seconds.
session = client.browser.sessions.create(url=url)
print("session:", session.session_id)

try:
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(session.cdp_url)
        page = browser.contexts[0].pages[0]
        page.wait_for_load_state("domcontentloaded")

        print("title:", page.title())
        for name in page.locator("h2").all_inner_texts()[:5]:
            print(" -", name)

        page.screenshot(path="/home/user/page.png")
        print("screenshot: /home/user/page.png")
        browser.close()  # disconnects only; the session keeps running
finally:
    # Sessions bill per minute until they end, so end it explicitly.
    httpx.delete(
        f"https://api.browser.tinyfish.ai/{session.session_id}",
        headers={"X-API-Key": os.environ["TINYFISH_API_KEY"]},
        timeout=30,
    )
    print("session closed")

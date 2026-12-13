"""Give TinyAgent a goal on a real site and get structured data back.

Usage: python3 agent_extract.py
"""
from tinyfish import RunStatus, TinyFish

client = TinyFish()  # reads TINYFISH_API_KEY

run = client.agent.run(
    url="https://scrapeme.live/shop",
    goal="Extract the first 5 product names and prices. Return as JSON.",
)

# COMPLETED means the agent finished, not that it got the data: check the result.
if run.status == RunStatus.COMPLETED:
    print(run.result)
else:
    raise SystemExit(f"Run ended with status {run.status}")

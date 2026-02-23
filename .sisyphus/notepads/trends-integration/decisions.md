## Trends Integration Decisions
- Chose to use WOEID 1 (Worldwide) for trends as a default.
- Implemented a fallback to static keywords from config if trend-based keyword generation fails or returns empty results.
- Kept `searchHotTweets` in `TwitterSearch` for backward compatibility.

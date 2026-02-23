## Twitter Search Module Implementation
- Created `TwitterSearch` class to encapsulate search logic.
- Used `TwitterClient` for API calls and `Config` for search parameters.
- Implemented `buildSearchQuery` to combine keywords and hashtags with exclusion filters.
## Tweet Filtering Logic
- Created `src/search/filter.ts` with `TweetFilter` class.
- Implemented filtering based on likes, retweets, followers, account age, and following/followers ratio.
- Updated `src/search/index.ts` to export `TweetFilter` and `FilterResult`.
- Used `export type` for `FilterResult` to satisfy `isolatedModules` requirement.

## Trends Cache Decisions
- Chose async methods for get() and set() to align with Bun's native file API, despite the context showing synchronous signatures.
- Included age in logging for better cache hit/miss visibility.

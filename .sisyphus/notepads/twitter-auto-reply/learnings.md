## Database Schema
- Used `bun:sqlite` for database operations as per project guidelines.
- Implemented a simple `init-db.ts` script to initialize the database from `schema.sql`.
- Tables created: `replies`, `dedup_windows`, `runs`, `stats`.
- Verified UNIQUE constraint on `replies.tweet_id` to prevent duplicate replies.
- Added indexes on `created_at` and `author_id` for performance.
## Twitter API Client Wrapper Implementation

### Key Decisions
- Used `twitter-api-v2` library for robust API interaction.
- Implemented a `withRetry` helper to handle rate limits (429 status) with exponential backoff.
- Supported both Bearer Token (for read operations like search) and OAuth 1.0a (for write operations like reply).
- Mapped raw API responses to clean, internal interfaces (`Tweet`, `TwitterUser`).

### Technical Details
- **Rate Limiting**: Max 3 retries with initial 1s delay, doubling each time.
- **Search**: Uses `v2.search` with expansions for author information.
- **Reply**: Uses `v2.reply` for posting responses to specific tweets.
- **User Info**: Methods for fetching specific user data and the authenticated user's own data.

### Verification
- Verified instantiation and method existence using a standalone script (`verify_client.ts`).
## LLM Client Wrapper
- Implemented OpenAI compatible client using usage: openai [-h] [-v] [-b API_BASE] [-k API_KEY] [-p PROXY [PROXY ...]]
              [-o ORGANIZATION] [-t {openai,azure}]
              [--api-version API_VERSION] [--azure-endpoint AZURE_ENDPOINT]
              [--azure-ad-token AZURE_AD_TOKEN] [-V]
              {api,tools,migrate,grit} ...

positional arguments:
  {api,tools,migrate,grit}
    api                 Direct API calls
    tools               Client side tools for convenience

options:
  -h, --help            show this help message and exit
  -v, --verbose         Set verbosity.
  -b, --api-base API_BASE
                        What API base url to use.
  -k, --api-key API_KEY
                        What API key to use.
  -p, --proxy PROXY [PROXY ...]
                        What proxy to use.
  -o, --organization ORGANIZATION
                        Which organization to run as (will use your default
                        organization if not specified)
  -t, --api-type {openai,azure}
                        The backend API to call, must be `openai` or `azure`
  --api-version API_VERSION
                        The Azure API version, e.g.
                        'https://learn.microsoft.com/en-us/azure/ai-
                        services/openai/reference#rest-api-versioning'
  --azure-endpoint AZURE_ENDPOINT
                        The Azure endpoint, e.g.
                        'https://endpoint.openai.azure.com'
  --azure-ad-token AZURE_AD_TOKEN
                        A token from Azure Active Directory,
                        https://www.microsoft.com/en-
                        us/security/business/identity-access/microsoft-entra-
                        id
  -V, --version         show program's version number and exit package.
- Supported custom  via  environment variable.
- Added retry logic with exponential backoff for .
- Implemented  using LLM to choose from predefined strategies.
- Exported types and client from .
## LLM Client Wrapper
- Implemented OpenAI compatible client using `openai` package.
- Supported custom `baseURL` via `LLM_BASE_URL` environment variable.
- Added retry logic with exponential backoff for `generateReply`.
- Implemented `selectStrategy` using LLM to choose from predefined strategies.
- Exported types and client from `src/llm/index.ts`.
## Logger and Error Handling Utilities
- Implemented structured JSON logging in `src/utils/logger.ts`.
- Created custom error classes in `src/utils/errors.ts` for better error categorization.
- Added `isRetryable` helper to identify transient errors.
- Exported all utilities from `src/utils/index.ts`.
- Verified logger output format with `bun -e`.
## Configuration Management
- Used Zod for schema validation.
- Implemented a deep merge to combine environment variables and JSON configuration.
- Environment variables take precedence over JSON configuration.
- Added a validation script  to verify configuration at runtime.
- Missing required fields (TWITTER_BEARER_TOKEN, LLM_API_KEY) correctly trigger validation errors and process exit.

## Configuration Management
- Used Zod for schema validation.
- Implemented a deep merge to combine environment variables and JSON configuration.
- Environment variables take precedence over JSON configuration.
- Added a validation script `src/config/validate.ts` to verify configuration at runtime.
- Missing required fields (TWITTER_BEARER_TOKEN, LLM_API_KEY) correctly trigger validation errors and process exit.
## Project Initialization
- Initialized project with Bun and TypeScript.
- Configured `tsconfig.json` with `NodeNext` module resolution as required.
- Created directory structure for all modules.
- Verified build success with `tsc`.
- Note: Existing files in `src` were backed up to `.backup/src` to ensure a clean initialization as per instructions.
## TypeScript ESM Build Fixes
- Changed `moduleResolution` to `bundler` in `tsconfig.json` for better Bun compatibility.
- Removed `.js` extensions from relative imports in source files (e.g., `src/config/index.ts`) to work with `bundler` resolution.
- Ensured `noEmit: false` is set when using `tsc` to generate a `dist` directory.
- `allowImportingTsExtensions: true` is incompatible with `noEmit: false` in `tsc`.

## Content Safety Checker Implementation
- Implemented  in .
- Added regex patterns for political extremism, financial advice, hate speech, and prompt injection.
- Added methods to check incoming tweets, generated replies, and sanitize text for LLM.
- Verified with unit tests in .

## Content Safety Checker Implementation
- Implemented ContentSafetyChecker in src/safety/content-checker.ts.
- Added regex patterns for political extremism, financial advice, hate speech, and prompt injection.
- Added methods to check incoming tweets, generated replies, and sanitize text for LLM.
- Verified with unit tests in src/safety/content-checker.test.ts.
- Implemented DedupManager for author deduplication using bun:sqlite.
- Used ON CONFLICT(author_id, window_start) DO UPDATE to handle window updates.
- Verified functionality with a test script using an in-memory database.

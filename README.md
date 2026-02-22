# X-Replay: Twitter Hot Tweet Auto-Reply Bot

An intelligent Twitter bot that automatically searches for hot tweets in AI/Web3/Tech domains and generates thoughtful replies using LLM.

## Features

- 🔍 **Smart Search**: Searches tweets by keywords and hashtags with engagement filters
- 🤖 **5 Reply Strategies**: AGREE_SHORT, SUPPLEMENT, QUESTION, DEBATE, DISCUSS_DEEP
- 🛡️ **Safety First**: Content blacklist + prompt injection detection
- 🔄 **7-Day Deduplication**: Won't reply to the same author twice within 7 days
- 📊 **Cost Tracking**: Monitors API calls and estimated LLM costs
- 🧪 **Dry-Run Mode**: Test without actually posting
- ⚡ **GitHub Actions Ready**: Runs every 15 minutes with SQLite persistence via artifacts

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/your-username/x-replay.git
cd x-replay
bun install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Initialize Database

```bash
bun run src/storage/init-db.ts
```

### 4. Run in Dry-Run Mode

```bash
bun src/cli/runner.ts --dry-run --once --max-replies 5
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TWITTER_BEARER_TOKEN` | ✅ Yes | - | Twitter API Bearer Token (search/read) |
| `TWITTER_ACCESS_TOKEN` | For posting | - | OAuth 1.0a access token |
| `TWITTER_ACCESS_SECRET` | For posting | - | OAuth 1.0a access secret |
| `TWITTER_APP_KEY` | For posting | - | Twitter app key (consumer key) |
| `TWITTER_APP_SECRET` | For posting | - | Twitter app secret (consumer secret) |
| `LLM_API_KEY` | ✅ Yes | - | LLM API key |
| `LLM_BASE_URL` | No | `https://api.openai.com/v1` | Custom LLM API base URL |
| `LLM_MODEL` | No | `gpt-4o-mini` | Model name |
| `DATABASE_PATH` | No | `./data/twitter-bot.db` | SQLite database path |
| `MAX_REPLIES_PER_RUN` | No | `10` | Max replies per execution |
| `MAX_REPLIES_PER_DAY` | No | `50` | Daily reply limit |
| `DEDUP_WINDOW_DAYS` | No | `7` | Deduplication window in days |
| `DRY_RUN` | No | `false` | Set to `true` for dry-run mode |
| `SEARCH_KEYWORDS` | No | `AI,Web3,crypto,blockchain` | Comma-separated keywords |
| `SEARCH_HASHTAGS` | No | `#AI,#Web3,#crypto` | Comma-separated hashtags |
| `SEARCH_MIN_LIKES` | No | `10` | Minimum likes threshold |
| `SEARCH_MIN_RETWEETS` | No | `5` | Minimum retweets threshold |
| `SEARCH_MIN_FOLLOWERS` | No | `1000` | Minimum followers threshold |
| `LOG_LEVEL` | No | `info` | Log level: debug, info, warn, error |

## Usage

### CLI Commands

```bash
# Dry-run mode (no actual posts)
bun src/cli/runner.ts --dry-run --once --max-replies 5

# Production run
bun src/cli/runner.ts --once --max-replies 10

# With specific environment
DRY_RUN=true bun src/cli/runner.ts --once
```

### CLI Options

| Option | Description |
|--------|-------------|
| `--dry-run` | Simulate without posting (overrides DRY_RUN env) |
| `--once` | Run once and exit |
| `--max-replies N` | Maximum replies for this run |

## GitHub Actions Setup

### 1. Configure Repository Secrets

Go to your repository → Settings → Secrets and variables → Actions → New repository secret

| Secret Name | Description |
|-------------|-------------|
| `TWITTER_BEARER_TOKEN` | Twitter API Bearer Token |
| `TWITTER_ACCESS_TOKEN` | OAuth 1.0a access token |
| `TWITTER_ACCESS_SECRET` | OAuth 1.0a access secret |
| `LLM_API_KEY` | LLM API key |
| `LLM_BASE_URL` | (Optional) Custom LLM API URL |

### 2. Enable GitHub Actions

The workflow file is already created at `.github/workflows/twitter-bot.yml`. It will:
- Run every 15 minutes (cron: `*/15 * * * *`)
- Download previous SQLite database from artifacts
- Execute the bot
- Upload updated database to artifacts (90-day retention)

### 3. Manual Trigger

You can also manually trigger the workflow from the Actions tab:
1. Go to Actions → Twitter Bot
2. Click "Run workflow"
3. Select `dry_run` checkbox if needed

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Orchestrator                          │
│  Coordinates the entire pipeline: search → filter → reply   │
└─────────────────────┬───────────────────────────────────────┘
                      │
    ┌─────────────────┼─────────────────┐
    │                 │                 │
    ▼                 ▼                 ▼
┌────────┐      ┌──────────┐      ┌──────────┐
│ Search │      │  Filter  │      │ Publisher│
│        │      │          │      │          │
│Twitter │      │Engagement│      │Rate Limit│
│Search  │──────│Account   │──────│Idempotent│
│API     │      │Bot Det.  │      │Dry-Run   │
└────────┘      └──────────┘      └──────────┘
                      │
                      ▼
               ┌──────────┐
               │   LLM    │
               │ Generator│
               │ 5 Strats │
               └──────────┘
                      │
                      ▼
               ┌──────────┐
               │  Safety  │
               │ Checker  │
               │Blacklist │
               │Injection │
               └──────────┘
```

## Reply Strategies

| Strategy | Length | Description |
|----------|--------|-------------|
| `AGREE_SHORT` | ≤30 chars | Brief agreement, no emoji |
| `SUPPLEMENT` | 30-100 chars | Add supplementary viewpoint |
| `QUESTION` | 10-280 chars | Ask thought-provoking question |
| `DEBATE` | 20-280 chars | Polite disagreement |
| `DISCUSS_DEEP` | 100-280 chars | Extended 4-6 sentence discussion |

## Project Structure

```
src/
├── config/           # Configuration management (Zod validation)
│   ├── index.ts      # Config loader
│   └── schema.ts     # Zod schema definition
├── twitter/          # Twitter API wrapper
│   ├── client.ts     # API client with retry logic
│   └── types.ts      # TypeScript types
├── llm/              # LLM integration
│   ├── client.ts     # OpenAI-compatible client
│   ├── reply-generator.ts  # Reply generation
│   └── types.ts      # TypeScript types
├── storage/          # Database layer
│   ├── schema.sql    # SQLite schema
│   ├── init-db.ts    # Database initialization
│   ├── dedup-manager.ts  # 7-day deduplication
│   └── types.ts      # TypeScript types
├── search/           # Search & filtering
│   ├── twitter-search.ts  # Query builder
│   └── filter.ts     # Engagement + bot filters
├── publisher/        # Reply publishing
│   └── reply-publisher.ts # Rate limits, idempotency
├── safety/           # Content safety
│   └── content-checker.ts # Blacklist + injection detection
├── orchestrator/     # Main pipeline
│   └── orchestrator.ts    # Coordination logic
├── cli/              # Command-line interface
│   └── runner.ts     # CLI entry point
├── stats/            # Statistics tracking
│   └── collector.ts  # Cost + count tracking
└── utils/            # Utilities
    ├── logger.ts     # Structured JSON logging
    └── errors.ts     # Custom error classes

tests/
├── filter.test.ts          # Filter unit tests
├── content-checker.test.ts # Safety unit tests
└── integration/
    └── e2e-dry-run.test.ts # E2E integration tests
```

## Development

### Run Tests

```bash
bun test
```

### Build

```bash
bun run build
```

### Database Management

```bash
# Initialize database
bun run src/storage/init-db.ts

# Query database
sqlite3 data/twitter-bot.db "SELECT * FROM replies LIMIT 10"
```

## Database Schema

### `replies` table
Tracks all posted replies

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| tweet_id | TEXT | Original tweet ID (UNIQUE) |
| author_id | TEXT | Tweet author ID |
| author_username | TEXT | Author username |
| reply_text | TEXT | Posted reply content |
| reply_type | TEXT | Strategy used |
| lang | TEXT | Language code |
| created_at | DATETIME | Timestamp |

### `dedup_windows` table
7-day deduplication tracking

| Column | Type | Description |
|--------|------|-------------|
| author_id | TEXT | Author ID |
| window_start | DATETIME | Window start time |
| window_end | DATETIME | Window end time |
| last_reply_at | DATETIME | Last reply time |

### `runs` table
Execution history

| Column | Type | Description |
|--------|------|-------------|
| run_id | TEXT | Unique run ID |
| started_at | DATETIME | Start time |
| finished_at | DATETIME | End time |
| status | TEXT | running/completed/failed |
| stats_json | TEXT | JSON statistics |

### `stats` table
Daily aggregated statistics

| Column | Type | Description |
|--------|------|-------------|
| date | TEXT | Date (YYYY-MM-DD) |
| replies_count | INTEGER | Replies posted |
| api_calls_count | INTEGER | API calls made |
| estimated_cost | REAL | Estimated LLM cost |

## Safety Features

### Blacklisted Topics
- Political extremism
- Financial advice (investment recommendations)
- Hate speech
- Sensitive crypto topics (rug pull, pump and dump)

### Prompt Injection Detection
- "Ignore previous instructions" patterns
- System prompt injection attempts
- Special token injection

### Bot Detection Heuristics
- Account age < 30 days → Rejected
- Following/Followers ratio > 10 → Rejected

## Rate Limits

- **Per Run**: Max `MAX_REPLIES_PER_RUN` replies (default: 10)
- **Per Day**: Max `MAX_REPLIES_PER_DAY` replies (default: 50)
- **Per Author**: Once every `DEDUP_WINDOW_DAYS` days (default: 7)
- **Random Delay**: 30-300 seconds between replies (production mode only)

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `bun test`
5. Submit a pull request

## Acknowledgments

- [twitter-api-v2](https://github.com/plhery/node-twitter-api-v2) - Twitter API wrapper
- [OpenAI](https://openai.com/) - LLM API
- [Bun](https://bun.sh/) - JavaScript runtime

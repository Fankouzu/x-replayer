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

### Twitter API 密钥

| 变量名 | 必需 | 默认值 | 描述 |
|--------|------|--------|------|
| `TWITTER_BEARER_TOKEN` | ✅ 是 | - | Bearer Token (搜索/读取操作必需) |
| `CONSUMER_KEY` | 发推需要 | - | Consumer Key (开发者后台 → Consumer Keys) |
| `CONSUMER_SECRET` | 发推需要 | - | Consumer Secret (开发者后台 → Consumer Keys) |
| `ACCESS_TOKEN` | 发推需要 | - | Access Token (开发者后台 → Authentication Tokens) |
| `ACCESS_TOKEN_SECRET` | 发推需要 | - | Access Token Secret (开发者后台 → Authentication Tokens) |
| `CLIENT_ID` | 否 | - | OAuth 2.0 Client ID (可选) |
| `CLIENT_SECRET` | 否 | - | OAuth 2.0 Client Secret (可选) |

### LLM 配置

| 变量名 | 必需 | 默认值 | 描述 |
|--------|------|--------|------|
| `LLM_API_KEY` | ✅ 是 | - | LLM API 密钥 |
| `LLM_BASE_URL` | 否 | `https://api.openai.com/v1` | 自定义 LLM API URL |
| `LLM_MODEL` | 否 | `gpt-4o-mini` | 模型名称 |
| `LLM_TIMEOUT` | 否 | `30000` | 请求超时 (毫秒) |

### Bot 行为配置

| 变量名 | 必需 | 默认值 | 描述 |
|--------|------|--------|------|
| `DATABASE_PATH` | 否 | `./data/twitter-bot.db` | SQLite 数据库路径 |
| `MAX_REPLIES_PER_RUN` | 否 | `10` | 每次运行最大回复数 |
| `MAX_REPLIES_PER_DAY` | 否 | `50` | 每日最大回复数 |
| `DEDUP_WINDOW_DAYS` | 否 | `7` | 去重窗口天数 |
| `DRY_RUN` | 否 | `false` | 设为 `true` 启用模拟模式 |

### 搜索配置

| 变量名 | 必需 | 默认值 | 描述 |
|--------|------|--------|------|
| `SEARCH_KEYWORDS` | 否 | `AI,Web3,crypto,blockchain` | 逗号分隔的关键词 |
| `SEARCH_HASHTAGS` | 否 | `#AI,#Web3,#crypto` | 逗号分隔的标签 |
| `SEARCH_MIN_LIKES` | 否 | `10` | 最小点赞数阈值 |
| `SEARCH_MIN_RETWEETS` | 否 | `5` | 最小转推数阈值 |
| `SEARCH_MIN_FOLLOWERS` | 否 | `1000` | 最小粉丝数阈值 |

### 日志配置

| 变量名 | 必需 | 默认值 | 描述 |
|--------|------|--------|------|
| `LOG_LEVEL` | 否 | `info` | 日志级别: debug, info, warn, error |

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

### 1. 在 Twitter 开发者后台获取密钥

1. 访问 https://developer.twitter.com/en/portal/dashboard
2. 选择你的项目和应用
3. 在 **Keys and tokens** 页面获取:
   - **Consumer Keys** → Consumer Key, Consumer Secret
   - **Authentication Tokens** → Access Token, Access Token Secret
   - **Bearer Token**

### 2. 配置 GitHub Repository Secrets

进入你的仓库 → Settings → Secrets and variables → Actions → New repository secret

| Secret 名称 | 描述 |
|-------------|------|
| `TWITTER_BEARER_TOKEN` | Twitter Bearer Token |
| `CONSUMER_KEY` | Twitter Consumer Key |
| `CONSUMER_SECRET` | Twitter Consumer Secret |
| `ACCESS_TOKEN` | Twitter Access Token |
| `ACCESS_TOKEN_SECRET` | Twitter Access Token Secret |
| `LLM_API_KEY` | LLM API 密钥 |
| `LLM_BASE_URL` | (可选) 自定义 LLM API URL |

### 3. 启用 GitHub Actions

工作流文件已创建在 `.github/workflows/twitter-bot.yml`。它会：
- 每 15 分钟运行一次 (cron: `*/15 * * * *`)
- 从 artifacts 下载之前的 SQLite 数据库
- 执行 bot
- 上传更新后的数据库到 artifacts (90天保留)

### 4. 手动触发

你也可以从 Actions 标签页手动触发工作流：
1. 进入 Actions → Twitter Bot
2. 点击 "Run workflow"
3. 根据需要选择 `dry_run` 复选框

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

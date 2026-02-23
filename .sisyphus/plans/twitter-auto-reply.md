# Twitter Hot Tweet Auto-Reply Tool - Work Plan

## TL;DR

> **Quick Summary**: 开发一个基于Twitter热点搜索的自动回复工具，使用LLM生成智能回复，通过GitHub Actions每15分钟运行。MVP优先实现核心闭环，Web UI和趋势API作为二期功能。
> 
> **Deliverables**: 
> - Twitter热点搜索与筛选模块
> - LLM回复生成模块（5种策略）
> - 幂等发布与去重模块
> - 持久化存储（SQLite）
> - GitHub Actions定时任务
> - Dry-run CLI与测试套件
> - （二期）简单Web界面 + 统计报表
> 
> **Estimated Effort**: Medium
> **Parallel Execution**: YES - 4 waves
> **Critical Path**: Project Setup → Twitter Client → Search Logic → Reply Generator → Publisher → GitHub Actions

---

## Context

### Original Request
开发一款Twitter热点推文自动回复工具：
- 基于行业热点内容搜索（AI/Web3/科技）
- 使用LLM生成回复（5种策略）
- GitHub Actions每15分钟运行
- 去重规则：同一账号7天内只回复一次
- 支持中英文及其他语言
- 简单Web界面 + 数据统计报表

### Interview Summary
**Key Discussions**:
- **API模式**: Twitter Pay-per-usage (预付费credits)，非固定订阅
- **监控方式**: 基于热点搜索（关键词+Hashtag+热度排序），而非预定义KOL列表
- **推文筛选**: 仅原创+热度阈值(点赞>10,转发>5)+粉丝>1000+基础机器人检测
- **回复策略**: 5种类型（AI自动判断）
- **语言策略**: 跟随原文语言
- **反Spam**: 随机延迟(30-300秒)+内容多样性检查
- **LLM**: GPT-4o-mini/Claude Haiku (OpenAI兼容API)

**Research Findings**:
- Twitter API v2 Search端点可用（recent search + full-archive search）
- Trends API可用性需验证 → 降级为二期功能
- 推荐库: `twitter-api-v2` (官方API标准库)
- LLM Prompt工程: 角色化+负向约束+长度控制

### Metis Review
**Identified Gaps** (addressed):
- **Trends API风险**: 降级为二期功能，MVP只用recent search
- **持久化方案**: 使用SQLite + 文件持久化（GitHub Artifact同步）
- **机器人检测**: 限制为基础启发式（账号年龄、默认头像、关注/粉丝比）
- **幂等性**: DB层唯一约束 + run_id锁
- **安全合规**: 敏感话题黑名单 + prompt注入防护 + 每日上限

---

## Work Objectives

### Core Objective
构建一个可靠、安全、成本可控的Twitter自动回复系统，能够：
1. 自动发现AI/Web3/科技领域热点内容
2. 智能筛选值得回复的推文
3. 生成有价值的回复内容
4. 避免Spam和账号封禁风险
5. 提供可观测性（统计报表）

### Concrete Deliverables
- `src/` - 核心TypeScript代码
- `twitter-client/` - Twitter API v2封装
- `search/` - 热点搜索与筛选逻辑
- `llm/` - LLM回复生成模块
- `publisher/` - 发布与去重模块
- `storage/` - SQLite持久化层
- `cli/` - Dry-run CLI工具
- `web/` - 简单Web界面（二期）
- `.github/workflows/` - GitHub Actions配置
- `tests/` - 单元测试与集成测试

### Definition of Done
 [ ] `npm ci && npm run build && npm test` → PASS
 [ ] `node dist/cli/runner.js --once --dry-run --max-replies 3` → 输出候选回复且退出码0
 [ ] 连续两次运行幂等验证 → 第二次skipped_due_to_dedup >= 1
 [ ] `npm run db:check` → 数据库表存在且唯一索引生效
 [ ] GitHub Actions dry-run成功（mock模式）
- [ ] `npm ci && npm run build && npm test` → PASS
- [ ] `node dist/runner.js --once --dry-run --max-replies 3` → 输出候选回复且退出码0
- [ ] 连续两次运行幂等验证 → 第二次skipped_due_to_dedup >= 1
- [ ] `node dist/db-check.js` → 数据库表存在且唯一索引生效
- [ ] GitHub Actions dry-run成功（mock模式）

- [ ] `npm ci && npm run build && npm test` → PASS
- [ ] `node dist/cli/runner.js --once --dry-run --max-replies 3` → 输出候选回复且退出码0
- [ ] 连续两次运行幂等验证 → 第二次skipped_due_to_dedup >= 1
- [ ] `node dist/cli/db-check.js` → 数据库表存在且唯一索引生效
- [ ] GitHub Actions dry-run成功（mock模式）

### 五种LLM回复策略定义 (CRITICAL)

| 策略 | 枚举值 | 描述 | 约束 | 示例 |
|------|--------|------|------|------|
| 短赞同 | `AGREE_SHORT` | 简短表达赞同 | ≤30字符, 无emoji | "完全同意。" "这点说得好。" |
| 中等补充 | `SUPPLEMENT` | 提供补充观点 | 30-100字符 | "另一点值得考虑：..." "换个角度看..." |
| 温和提问 | `QUESTION` | 以问题引发思考 | 必须包含问号 | "好奇你怎么看X？" |
| 友好辩论 | `DEBATE` | 礼貌表达不同意见 | 避免攻击性语气 | "这点我有不同看法..." |
| 深度讨论 | `DISCUSS_DEEP` | 4-6句展开讨论 | 100-280字符 | 完整的论证/分析 |

**策略选择输入**: `Tweet` 对象
**策略选择输出**: `ReplyStrategy` 枚举值
**AI判断逻辑**: 分析推文类型（观点/成就/问题/争议），选择最适合的策略
### Must Have (MVP)
- ✅ Twitter recent search + 规则筛选
- ✅ LLM回复生成（5种策略，AI自动判断）
- ✅ 幂等发布与7天去重
- ✅ 随机延迟与内容多样性检查
- ✅ SQLite持久化
- ✅ Dry-run CLI
- ✅ 单元测试覆盖核心逻辑
- ✅ GitHub Actions定时任务
- ✅ 敏感话题黑名单
- ✅ 每日回复上限

### Must NOT Have (Guardrails from Metis)
- ❌ 不承诺"可靠机器人检测"（只做基础启发式）
- ❌ 不在MVP中实现Trends API（需验证可用性）
- ❌ 不做复杂的Web管理界面（二期）
- ❌ 不允许随机延迟超过单次job时间上限
- ❌ 不允许无上限的LLM调用（必须有熔断）
- ❌ 不生成敏感话题内容（政治极端、金融建议、仇恨言论）
- ❌ AI slop pattern: 过度礼貌、固定句式、模板化回复

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (bun test / vitest)
- **Automated tests**: Tests-after (先实现核心功能，后补充测试)
 **Framework**: bun test (setup in Task 1)
- **If TDD**: N/A

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **CLI**: Use Bash — Run command, validate exit code and output
- **API/Backend**: Use Bash (curl) — Send requests, assert status + response fields
- **Database**: Use Bash (sqlite3) — Query tables, assert structure and constraints
- **GitHub Actions**: Use Bash (act/gh) — Validate workflow syntax and dry-run

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — foundation + scaffolding):
├── Task 1: Project scaffolding + TypeScript config [quick]
├── Task 2: SQLite database schema + migrations [quick]
├── Task 3: Twitter API client wrapper [quick]
├── Task 4: LLM client wrapper (OpenAI compatible) [quick]
├── Task 5: Configuration management (env + JSON) [quick]
└── Task 6: Logger + error handling utilities [quick]

Wave 2 (After Wave 1 — core business logic):
├── Task 7: Twitter search module (keywords + hashtags + filters) [deep]
├── Task 8: Tweet filtering logic (quality + dedup + bot detection) [deep]
├── Task 9: LLM reply generator (5 strategies + language detection) [deep]
├── Task 10: Reply publisher (rate limit + idempotency + random delay) [deep]
├── Task 11: Content safety checker (blacklist + prompt injection) [quick]
└── Task 12: Deduplication manager (7-day window + DB constraints) [quick]

Wave 3 (After Wave 2 — integration + scheduling):
├── Task 13: Main orchestrator (search → filter → generate → publish) [deep]
├── Task 14: CLI runner (--dry-run, --once, --max-replies) [quick]
├── Task 15: GitHub Actions workflow (cron + secrets + artifacts) [quick]
├── Task 16: Statistics collector (reply counts + API costs) [unspecified-high]
├── Task 17: Unit tests for core modules [unspecified-high]
└── Task 18: Integration tests (end-to-end dry-run) [unspecified-high]

Wave 4 (After Wave 3 — optional Phase 2 features):
├── Task 19: Web UI server (Hono + simple dashboard) [visual-engineering]
├── Task 20: Web UI - reply history view [visual-engineering]
├── Task 21: Web UI - statistics dashboard [visual-engineering]
├── Task 22: Trends API integration (if available) [unspecified-high]
└── Task 23: Advanced bot detection heuristics [unspecified-high]

Wave FINAL (After ALL tasks — verification):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
├── Task F3: Real manual QA (unspecified-high)
└── Task F4: Scope fidelity check (deep)

Critical Path: T1 → T3 → T7 → T9 → T10 → T13 → T15 → T17 → F1-F4
Parallel Speedup: ~60% faster than sequential
Max Concurrent: 6 (Waves 1 & 2)
```

### Dependency Matrix

- **1-6**: — — 7-18
- **3**: — 7, 8, 10
- **4**: — 9, 11
- **2**: — 8, 10, 12, 16
- **7**: 3 — 8
- **8**: 2, 7 — 13
- **9**: 4 — 11, 13
- **10**: 2, 3 — 13
- **11**: 4, 9 — 13
- **12**: 2 — 10, 13
- **13**: 8, 9, 10, 11, 12 — 14, 15
- **14**: 13 — 18
- **15**: 13, 14 — 
- **16**: 2, 13 — 20, 21
- **17**: 7-13 — 
- **18**: 13, 14, 17 — 

### Agent Dispatch Summary

- **Wave 1**: **6 tasks** — T1-T2 → `quick`, T3-T6 → `quick`
- **Wave 2**: **6 tasks** — T7-T9 → `deep`, T10 → `deep`, T11-T12 → `quick`
- **Wave 3**: **6 tasks** — T13 → `deep`, T14-T15 → `quick`, T16-T18 → `unspecified-high`
- **Wave 4**: **5 tasks** — T19-T21 → `visual-engineering`, T22-T23 → `unspecified-high`
- **FINAL**: **4 tasks** — F1 → `oracle`, F2-F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

> Implementation + Test = ONE Task. Never separate.
> EVERY task MUST have: Recommended Agent Profile + Parallelization info + QA Scenarios.

- [ ] 1. Project Scaffolding + TypeScript Config

  **What to do**:
  - Initialize Node.js project with TypeScript
  - Configure `tsconfig.json` (strict mode, ES2022 target)
  - Setup `package.json` with dependencies:
    - `twitter-api-v2` - Twitter API client
    - `openai` - LLM client (支持自定义baseURL)
    - `better-sqlite3` - SQLite database
    - `hono` - Web framework (二期)
    - `zod` - Schema validation
  - Setup ESLint + Prettier
  - Create directory structure: `src/{twitter,llm,storage,cli,web}/`

  **Must NOT do**:
  - 不安装不必要的依赖
  - 不配置过于复杂的build流程

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准项目初始化，无需复杂决策
  - **Skills**: []
  
  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 2-6)
  - **Blocks**: All Wave 2-4 tasks
  - **Blocked By**: None

  **References**:
  - `tsconfig.json`标准配置
  - Node.js项目最佳实践

  **Acceptance Criteria**:
  - [ ] `npm ci` 成功
  - [ ] `npm run build` 成功
  - [ ] 目录结构正确

  **QA Scenarios**:
  ```
  Scenario: Project build succeeds
    Tool: Bash
    Steps:
      1. npm ci
      2. npm run build
    Expected Result: Exit code 0, dist/ directory created
    Evidence: .sisyphus/evidence/task-01-build-success.log
  ```

  **Commit**: YES
  - Message: `chore: init project with TypeScript config`
  - Files: `package.json, tsconfig.json, .eslintrc, .prettierrc`

---

- [ ] 2. SQLite Database Schema + Migrations

  **What to do**:
  - Design database schema:
    - `replies` table: id, tweet_id, author_id, reply_text, reply_type, lang, created_at
    - `dedup_windows` table: author_id, window_start, window_end, last_reply_at
    - `runs` table: run_id, started_at, finished_at, status, stats_json
    - `stats` table: date, replies_count, api_calls_count, estimated_cost
  - Create migration system (simple SQL files)
  - Implement `init-db.ts` script
  - Add unique constraints:
    - `replies.tweet_id` UNIQUE
    - `dedup_windows(author_id, window_start)` UNIQUE

  **Must NOT do**:
  - 不使用ORM（增加复杂度）
  - 不过度设计schema

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准SQLite schema设计
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 8, 10, 12, 16
  - **Blocked By**: None

  **References**:
  - SQLite best practices
  - 去重窗口设计模式

  **Acceptance Criteria**:
  - [ ] `node dist/init-db.js` 创建数据库文件
  - [ ] 表结构正确
  - [ ] 唯一索引生效

  **QA Scenarios**:
  ```
  Scenario: Database initialization succeeds
    Tool: Bash
    Steps:
      1. node dist/init-db.js
      2. sqlite3 data/twitter-bot.db ".schema"
    Expected Result: All tables created with correct constraints
    Evidence: .sisyphus/evidence/task-02-db-schema.sql

  Scenario: Unique constraint prevents duplicate tweet_id
    Tool: Bash
    Steps:
      1. sqlite3 data/twitter-bot.db "INSERT INTO replies (tweet_id, author_id, reply_text, reply_type, lang) VALUES ('123', '456', 'test', 'agree', 'en')"
      2. sqlite3 data/twitter-bot.db "INSERT INTO replies (tweet_id, author_id, reply_text, reply_type, lang) VALUES ('123', '789', 'test2', 'agree', 'en')"
    Expected Result: Second INSERT fails with UNIQUE constraint error
    Evidence: .sisyphus/evidence/task-02-unique-constraint.log
  ```

  **Commit**: YES
  - Message: `feat(db): add SQLite schema and migrations`
  - Files: `src/storage/schema.sql, src/storage/init-db.ts`

---

- [ ] 3. Twitter API Client Wrapper

  **What to do**:
  - Create `src/twitter/client.ts`
  - Wrap `twitter-api-v2` library
  - Implement methods:
    - `searchTweets(query: string, options: SearchOptions): Promise<Tweet[]>`
    - `postReply(tweetId: string, text: string): Promise<ReplyResult>`
    - `getUser(userId: string): Promise<User>`
  - Add rate limit handling (自动重试)
  - Add error logging
  - Support Bearer Token + OAuth 2.0

  **Must NOT do**:
  - 不在MVP中实现Filtered Stream（使用polling即可）
  - 不暴露未使用的API方法

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准API wrapper实现
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 7, 8, 10
  - **Blocked By**: None

  **References**:
  - `twitter-api-v2` docs: https://github.com/plhery/node-twitter-api-v2
  - Search API: `GET /2/tweets/search/recent`
  - Reply API: `POST /2/tweets`

  **Acceptance Criteria**:
  - [ ] `searchTweets` 方法可调用
  - [ ] `postReply` 方法可调用
  - [ ] Rate limit handling 正确

  **QA Scenarios**:
  ```
  Scenario: Twitter client initialization succeeds
    Tool: Bash
    Steps:
      1. node -e "const {TwitterClient} = require('./dist/twitter/client'); const c = new TwitterClient({bearerToken: 'test'}); console.log(c);"
    Expected Result: Client instance created without errors
    Evidence: .sisyphus/evidence/task-03-client-init.log
  ```

  **Commit**: YES
  - Message: `feat(twitter): add API client wrapper`
  - Files: `src/twitter/client.ts, src/twitter/types.ts`

---

- [ ] 4. LLM Client Wrapper (OpenAI Compatible)

  **What to do**:
  - Create `src/llm/client.ts`
  - Wrap `openai` npm package
  - Support custom baseURL (from env `LLM_BASE_URL`)
  - Implement method:
    - `generateReply(tweet: Tweet, strategy: ReplyStrategy): Promise<string>`
  - Support models: GPT-4o-mini, Claude Haiku
  - Add timeout + retry logic

  **Must NOT do**:
  - 不硬编码API key（必须从env读取）
  - 不允许无限重试

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准LLM wrapper实现
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 9, 11
  - **Blocked By**: None

  **References**:
  - OpenAI Node SDK: https://github.com/openai/openai-node
  - Custom baseURL配置

  **Acceptance Criteria**:
  - [ ] 支持自定义baseURL
  - [ ] 支持多个模型
  - [ ] 超时+重试逻辑正确

  **QA Scenarios**:
  ```
  Scenario: LLM client respects custom baseURL
    Tool: Bash
    Steps:
      1. LLM_BASE_URL=https://custom.api.com/v1 node -e "const {LLMClient} = require('./dist/llm/client'); const c = new LLMClient(); console.log(c.baseURL);"
    Expected Result: Output contains "https://custom.api.com/v1"
    Evidence: .sisyphus/evidence/task-04-llm-baseurl.log
  ```

  **Commit**: YES
  - Message: `feat(llm): add OpenAI-compatible client wrapper`
  - Files: `src/llm/client.ts, src/llm/types.ts`

---

- [ ] 5. Configuration Management

  **What to do**:
  - Create `src/config/index.ts`
  - Support environment variables:
    - `TWITTER_BEARER_TOKEN`
    - `TWITTER_ACCESS_TOKEN`, `TWITTER_ACCESS_SECRET` (OAuth)
    - `LLM_API_KEY`
    - `LLM_BASE_URL`
    - `LLM_MODEL` (default: gpt-4o-mini)
    - `DATABASE_PATH` (default: ./data/twitter-bot.db)
    - `MAX_REPLIES_PER_RUN` (default: 10)
    - `DRY_RUN` (default: false)
  - Support JSON config file: `config.json`
  - Use `zod` for validation

  **Must NOT do**:
  - 不硬编码默认值（使用环境变量）
  - 不暴露敏感信息到日志

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准配置管理
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Most Wave 2+ tasks
  - **Blocked By**: None

  **References**:
  - dotenv最佳实践
  - Zod schema validation

  **Acceptance Criteria**:
  - [ ] 所有配置项可从env读取
  - [ ] 必填项缺失时报错
  - [ ] 支持JSON config文件

  **QA Scenarios**:
  ```
  Scenario: Config validation rejects missing required fields
    Tool: Bash
    Steps:
      1. unset TWITTER_BEARER_TOKEN
      2. node dist/cli/validate-config.js
    Expected Result: Exit code 1, error message about missing TWITTER_BEARER_TOKEN
    Evidence: .sisyphus/evidence/task-05-config-validation.log
  ```

  **Commit**: YES
  - Message: `feat(config): add configuration management`
  - Files: `src/config/index.ts, src/config/schema.ts`

---

- [ ] 6. Logger + Error Handling Utilities

  **What to do**:
  - Create `src/utils/logger.ts`
  - Implement structured logging (JSON format)
  - Support log levels: DEBUG, INFO, WARN, ERROR
  - Add request ID tracking
  - Create `src/utils/errors.ts`
  - Define custom error classes:
    - `TwitterAPIError`
    - `LLMError`
    - `DatabaseError`
    - `RateLimitError`
  - Implement error recovery helpers

  **Must NOT do**:
  - 不使用console.log（使用logger）
  - 不吞掉错误（必须记录）

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: 标准工具函数
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: All Wave 2+ tasks
  - **Blocked By**: None

  **References**:
  - Pino/Winston logger patterns
  - Error handling best practices

  **Acceptance Criteria**:
  - [ ] Logger输出JSON格式
  - [ ] 自定义错误类可用
  - [ ] Request ID追踪正确

  **QA Scenarios**:
  ```
  Scenario: Logger outputs structured JSON
    Tool: Bash
    Steps:
      1. node -e "const {logger} = require('./dist/utils/logger'); logger.info('test', {key: 'value'});"
    Expected Result: JSON output with timestamp, level, message, and key-value pairs
    Evidence: .sisyphus/evidence/task-06-logger-json.log
  ```

  **Commit**: YES
  - Message: `feat(utils): add logger and error handling`
  - Files: `src/utils/logger.ts, src/utils/errors.ts`

---

- [ ] 7. Twitter Search Module
  **What to do**: Create `src/search/twitter-search.ts`, build search queries (AI/Web3 keywords + hashtags), implement `searchHotTweets()`, add `-is:retweet -is:reply` filters
  **Must NOT do**: No Filtered Stream in MVP, max 100 tweets per search
  **Acceptance Criteria**: Search query built correctly, returns tweets with author info
  **QA**: `bun test tests/search.test.ts` → valid tweets output
  **Commit**: `feat(search): add Twitter search module`

- [ ] 8. Tweet Filtering Logic
  **What to do**: Create `src/search/filter.ts`, implement pipeline (原创检查→热度阈值→账号质量→机器人检测→7天去重)
  **Must NOT do**: No ML models, no external APIs for bot detection
  **Acceptance Criteria**: All filters implemented, returns rejection reasons
  **QA**: `npm test -- --grep filter` → "rejected: followers_count < 1000"
  **Commit**: `feat(search): add tweet filtering pipeline`

- [ ] 9. LLM Reply Generator (5 Strategies)
  **What to do**: Create `src/llm/reply-generator.ts`, implement 5 strategies per table above, AI auto-selects strategy based on tweet type
  **Must NOT do**: No sensitive content, no templated replies, max 280 chars
  **Acceptance Criteria**: All 5 strategies implemented, language follows original, ≤280 chars
  **QA**: `bun test tests/reply-generator.test.ts --lang=zh` → Chinese reply
  **Commit**: `feat(llm): add reply generator with 5 strategies`

- [ ] 10. Reply Publisher (Rate Limit + Idempotency)
  **What to do**: Create `src/publisher/reply-publisher.ts`, implement flow (random delay 30-300s → idempotent check → publish → record → update dedup window)
  **Must NOT do**: Max 5min delay, max 3 retries, no actual publish in dry-run
  **Acceptance Criteria**: Random delay, pre-publish idempotent check, daily limit, dry-run safe
  **QA**: `npm test -- --grep publisher` → "daily limit reached"
  **Commit**: `feat(publisher): add reply publisher with rate limiting`

- [ ] 11. Content Safety Checker
  **What to do**: Create `src/safety/content-checker.ts`, implement blacklist topics + prompt injection detection
  **Must NOT do**: No blacklisted content, no injection bypass
  **Acceptance Criteria**: Blacklist detection, injection detection, reject unsafe content
  **QA**: `npm test -- --grep safety` → "rejected: blacklisted"
  **Commit**: `feat(safety): add content safety checker`

- [ ] 12. Deduplication Manager
  **What to do**: Create `src/storage/dedup-manager.ts`, implement `isAuthorInWindow()` and `markAuthorReplied()`, 7-day window calculation
  **Must NOT do**: No in-memory state, no overlapping windows
  **Acceptance Criteria**: 7-day window correct, DB unique constraint works, auto-cleanup old windows
  **QA**: `bun test tests/dedup.test.ts` → window check works
  **Commit**: `feat(storage): add deduplication manager`

- [ ] 13. Main Orchestrator
  **What to do**: Create `src/orchestrator/index.ts`, implement flow: search→filter→for each: generate→safety check→publish→collect stats
  **Must NOT do**: Max maxReplies per run, no skip safety check
  **Acceptance Criteria**: Complete flow works, run_id tracking, graceful shutdown
  **QA**: `DRY_RUN=1 node dist/orchestrator/index.js --max-replies 2` → candidates + replies output
  **Commit**: `feat(orchestrator): add main orchestrator`

- [ ] 14. CLI Runner
  **What to do**: Create `src/cli/runner.ts`, parse --dry-run, --once, --max-replies, --fixed-now args, call orchestrator, output JSON, exit codes 0/1
  **Must NOT do**: No daemon mode, no non-JSON to stdout
  **Acceptance Criteria**: All args parsed, JSON output, correct exit codes
  **QA**: `node dist/cli/runner.js --once --dry-run --max-replies 1` → dryRun:true in output
  **Commit**: `feat(cli): add CLI runner`

- [ ] 15. GitHub Actions Workflow (CRITICAL - Artifact Persistence)
  **What to do**: Create `.github/workflows/twitter-bot.yml`:
    ```yaml
    jobs:
      run-bot:
        steps:
          - uses: actions/checkout@v4
          - name: Download previous DB artifact
            uses: dawidd6/action-download-artifact@v3
            with:
              workflow: twitter-bot.yml
              name: twitter-bot-db
              path: data
              if_no_artifact_found: ignore
          - name: Setup Node and install
            uses: actions/setup-node@v4
          - run: npm ci && npm run build
          - name: Init DB if not exists
            run: node dist/cli/init-db.js
          - name: Run bot
            run: node dist/cli/runner.js --once --max-replies ${{ secrets.MAX_REPLIES }}
            env:
              TWITTER_BEARER_TOKEN: ${{ secrets.TWITTER_BEARER_TOKEN }}
              LLM_API_KEY: ${{ secrets.LLM_API_KEY }}
          - name: Upload DB artifact
            uses: actions/upload-artifact@v4
            with:
              name: twitter-bot-db
              path: data/twitter-bot.db
              retention-days: 90
    ```
  **Key Action**: `dawidd6/action-download-artifact@v3` - downloads artifact from previous workflow runs
  **Artifact Name**: `twitter-bot-db`
  **Artifact Path**: `data/twitter-bot.db`
  **Retention**: 90 days
  **Failure Strategy**: `if_no_artifact_found: ignore` - first run creates fresh DB
  **Must NOT do**: No hardcoded secrets, no parallel runs (use concurrency: cancel-in-progress)
  **Acceptance Criteria**: Workflow syntax valid, secrets referenced, artifact persists across runs
  **QA**: `gh workflow validate .github/workflows/twitter-bot.yml` → exit code 0
  **Commit**: `ci: add GitHub Actions workflow with artifact persistence`
  **What to do**: Create `.github/workflows/twitter-bot.yml`:
    - **Step 1**: Download previous artifact `twitter-bot-db` to `data/twitter-bot.db`
    - **Step 2**: Run `node dist/cli/runner.js --once --max-replies $MAX_REPLIES`
    - **Step 3**: Upload artifact `twitter-bot-db` from `data/twitter-bot.db`
    - Configure cron: `*/15 * * * *`, secrets, concurrency control
  **Artifact Name**: `twitter-bot-db`
  **Artifact Path**: `data/twitter-bot.db`
  **Retention**: 90 days (default)
  **Failure Strategy**: If download fails (first run), create fresh DB via init-db.ts
  **Must NOT do**: No hardcoded secrets, no parallel runs
  **Acceptance Criteria**: Workflow syntax valid, secrets referenced, artifact upload/download works, concurrency control
  **QA**: `gh workflow validate .github/workflows/twitter-bot.yml` → exit code 0
  **Commit**: `ci: add GitHub Actions workflow with artifact persistence`

- [ ] 16. Statistics Collector
  **What to do**: Create `src/stats/collector.ts`, collect replies count, API calls, estimated cost, filter rates, store in stats table
  **Must NOT do**: No PII data, update once per run end
  **Acceptance Criteria**: Stats collected correctly, query interface available, cost estimation reasonable
  **QA**: Insert 5 test replies, query daily stats → replies_count: 5
  **Commit**: `feat(stats): add statistics collector`

- [ ] 17. Unit Tests
  **What to do**: Setup bun test, create tests/, write tests for filter, reply-generator, safety-checker, dedup-manager, >80% coverage
  **Must NOT do**: No testing third-party libs, no integration tests (see T18)
  **Acceptance Criteria**: All core modules tested, >80% coverage, `npm test` passes
  **QA**: `npm test` → all tests pass, exit code 0
  **Commit**: `test: add unit tests for core modules`

- [ ] 18. Integration Tests
  **What to do**: Create `tests/integration/e2e-dry-run.test.ts`, mock all APIs, test complete flow, verify DB state, test idempotency, test error scenarios
  **Must NOT do**: No real API calls in CI, no external service dependencies
  **Acceptance Criteria**: Complete flow test passes, idempotency verified, error handling correct
  **QA**: `npm run test:integration` → all integration tests pass
  **Commit**: `test: add integration tests`

---

## Final Verification Wave

> 4 review agents run in PARALLEL. ALL must APPROVE. Rejection → fix → re-run.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists. For each "Must NOT Have": search codebase for forbidden patterns. Check evidence files exist. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `npm run build` + `npm test`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names.
  Output: `Build [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high`
  Start from clean state. Execute EVERY QA scenario from EVERY task. Test cross-task integration. Test edge cases: no candidates, API errors, rate limits. Save to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1 — everything in spec was built, nothing beyond spec was built. Check "Must NOT do" compliance. Detect cross-task contamination.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | VERDICT`

---

## Commit Strategy

- **1-6**: Individual commits per task (Wave 1)
  - `chore: init project` (T1)
  - `feat(db): add schema` (T2)
  - `feat(twitter): add client` (T3)
  - `feat(llm): add client` (T4)
  - `feat(config): add management` (T5)
  - `feat(utils): add logger` (T6)

- **7-12**: Individual commits per task (Wave 2)
- **13-18**: Individual commits per task (Wave 3)
- **19-23**: Individual commits per task (Wave 4 - optional)

---

## Success Criteria

### Verification Commands
```bash
# Build & Test
npm ci && npm run build && npm test  # Expected: Exit code 0

# Dry-run CLI
node dist/cli/runner.js --once --dry-run --max-replies 3  # Expected: Output candidates, exit 0

# Idempotency check
node dist/cli/runner.js --once --dry-run --fixed-now "2026-02-22T00:00:00Z"
node dist/cli/runner.js --once --dry-run --fixed-now "2026-02-22T00:00:00Z"
node dist/runner.js --once --dry-run --fixed-now "2026-02-22T00:00:00Z"
# Expected: Second run shows skipped_due_to_dedup >= 1

# Database check
npm run db:check  # Expected: All tables exist, constraints valid

# GitHub Actions dry-run (local)
npm run build && node dist/cli/runner.js --once --dry-run  # Expected: Success in mock mode
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass
- [ ] Dry-run CLI works
- [ ] Idempotency verified
- [ ] Database constraints working
- [ ] GitHub Actions workflow valid

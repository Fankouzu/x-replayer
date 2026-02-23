# Trends API + LLM Search Integration

## TL;DR

> **Quick Summary**: 集成 X API v2 Trends API 获取热门话题，用 LLM 智能生成搜索关键词，通过 1 小时缓存策略将月成本控制在 ~$10。
> 
> **Deliverables**: 
> - Trends API 客户端支持
> - LLM 关键词生成器
> - 1 小时缓存机制
> - 动态搜索策略
> - 成本追踪日志
> 
> **Estimated Effort**: Medium
> **Parallel Execution**: YES - 4 tasks in 2 waves
> **Critical Path**: Task 1 → Task 2 → Task 3 → Task 4

---

## Context

### Original Request
当前搜索返回的推文互动率极低（100条中79条0点赞，最高仅6点赞）。用户希望通过 Trends API 获取热门话题，用 LLM 生成高效搜索关键词来提升推文质量，同时控制 API 调用成本。

### Interview Summary
**Key Discussions**:
- **Trends 来源**: 全球 (WOEID=1)，$0.01/次
- **LLM 频率**: 每小时一次（与 Trends 同步刷新）
- **失败策略**: 直接回退静态关键词（AI, Web3, crypto）
- **缓存策略**: 1 小时 TTL，失败不使用过期缓存

**Research Findings**:
- Trends API: `GET /2/trends/by/woeid/{woeid}` - 需要 Bearer Token（已有）
- 返回 `trend_name` 和可选 `tweet_count`
- 当前 twitter-api-v2 包不支持此端点，需要直接 fetch

### Metis Review
**Identified Gaps** (addressed):
- 端点可用性验证: 需要先测试 Trends API 是否可用
- LLM 输出过滤: 需要对生成关键词做长度/合法性校验
- 查询拼接安全: 需要处理特殊字符、emoji

---

## Work Objectives

### Core Objective
通过 Trends API + LLM 智能关键词提升搜索推文的互动率，同时将月成本控制在 ~$10。

### Concrete Deliverables
- `src/twitter/trends-client.ts` - Trends API 封装
- `src/search/keyword-generator.ts` - LLM 关键词生成器
- `src/utils/trends-cache.ts` - 文件缓存机制
- 更新 `src/search/twitter-search.ts` - 支持动态关键词
- 更新 `src/orchestrator/orchestrator.ts` - 集成新搜索流程

### Definition of Done
- [ ] Trends API 可用性测试通过
- [ ] 缓存机制测试通过（命中/过期）
- [ ] 搜索返回推文平均点赞 > 1
- [ ] `bun test` 全部通过

### Must Have
- Trends API 集成（全球趋势）
- 1 小时缓存
- LLM 关键词生成
- 静态关键词回退

### Must NOT Have (Guardrails)
- 不要实现多地区趋势合并
- 不要引入 Redis/数据库缓存
- 不要添加 UI/仪表盘
- 不要做地区自动识别

---

## Verification Strategy (MANDATORY)

### Test Decision
- **Infrastructure exists**: YES (bun test)
- **Automated tests**: TDD
- **Framework**: bun test
- **TDD**: 每个任务先写测试

### QA Policy
Every task MUST include agent-executed QA scenarios.

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation - parallel):
├── Task 1: Trends API 客户端 [quick]
└── Task 2: 缓存机制 [quick]

Wave 2 (Integration - sequential):
├── Task 3: LLM 关键词生成器 [quick]
└── Task 4: 搜索流程集成 [quick]

Wave FINAL (Verification):
└── Task F1: 端到端测试 [unspecified-high]
```

### Agent Dispatch Summary
- **Wave 1**: Task 1 → `quick`, Task 2 → `quick` (parallel)
- **Wave 2**: Task 3 → `quick`, Task 4 → `quick` (sequential)
- **Final**: F1 → `unspecified-high`

---

## TODOs

- [ ] 1. Trends API 客户端

  **What to do**:
  - 创建 `src/twitter/trends-client.ts`
  - 实现 `getTrends(woeid: number)` 方法
  - 使用 fetch 直接调用 `https://api.x.com/2/trends/by/woeid/{woeid}`
  - 添加错误处理和重试逻辑
  - 添加成本日志（每次调用 $0.01）

  **Must NOT do**:
  - 不要使用 twitter-api-v2 包（不支持此端点）
  - 不要调用超过 1 次/小时（缓存控制）

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []
  - **Reason**: 简单的 API 封装任务

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Task 2)
  - **Blocks**: Task 3
  - **Blocked By**: None

  **References**:
  - `src/twitter/client.ts` - 现有 API 调用模式
  - `https://docs.x.com/x-api/trends/get-trends-by-woeid` - API 文档
  - `.env` - TWITTER_BEARER_TOKEN

  **Acceptance Criteria**:
  - [ ] `getTrends(1)` 返回趋势数组
  - [ ] 错误时抛出明确异常
  - [ ] 日志记录成本

  **QA Scenarios**:
  ```
  Scenario: Trends API 成功获取
    Tool: Bash
    Steps:
      1. bun run src/test-trends-api.ts
      2. 验证输出包含 trend_name 字段
    Expected Result: 返回 50 个趋势
    Evidence: .sisyphus/evidence/task-1-trends-success.log

  Scenario: Trends API 失败回退
    Tool: Bash
    Steps:
      1. 设置错误 Bearer Token
      2. 运行测试脚本
    Expected Result: 抛出错误，返回 null
    Evidence: .sisyphus/evidence/task-1-trends-error.log
  ```

  **Commit**: YES
  - Message: `feat(twitter): add Trends API client`
  - Files: `src/twitter/trends-client.ts`

---

- [ ] 2. 缓存机制

  **What to do**:
  - 创建 `src/utils/trends-cache.ts`
  - 实现 `TrendsCache` 类
  - 支持 `get()` / `set()` / `isExpired()` 方法
  - TTL = 1 小时
  - 缓存文件路径: `data/trends-cache.json`
  - 包含 timestamp, trends, keywords

  **Must NOT do**:
  - 不要使用过期缓存（stale-if-error 策略已排除）

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []
  - **Reason**: 简单的文件缓存实现

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Task 1)
  - **Blocks**: Task 3
  - **Blocked By**: None

  **References**:
  - `src/storage/dedup-manager.ts` - 现有数据库模式参考
  - `data/` - 数据目录

  **Acceptance Criteria**:
  - [ ] 缓存命中时不触发 API 调用
  - [ ] TTL 过期后 isExpired() 返回 true
  - [ ] 文件不存在时 get() 返回 null

  **QA Scenarios**:
  ```
  Scenario: 缓存命中
    Tool: Bash
    Steps:
      1. 写入测试缓存文件
      2. 调用 cache.get()
      3. 验证返回缓存数据
    Expected Result: 返回缓存，不调用 API
    Evidence: .sisyphus/evidence/task-2-cache-hit.log

  Scenario: 缓存过期
    Tool: Bash
    Steps:
      1. 写入过期缓存（timestamp = now - 2h）
      2. 调用 cache.isExpired()
    Expected Result: 返回 true
    Evidence: .sisyphus/evidence/task-2-cache-expired.log
  ```

  **Commit**: YES
  - Message: `feat(utils): add trends cache with 1h TTL`
  - Files: `src/utils/trends-cache.ts`

---

- [ ] 3. LLM 关键词生成器

  **What to do**:
  - 创建 `src/search/keyword-generator.ts`
  - 实现 `generateKeywords(trends: Trend[]): Promise<string[]>` 方法
  - 使用 LLMClient 分析趋势，生成 5-10 个 broad keywords
  - 过滤敏感词、特殊字符
  - 限制关键词长度 3-30 字符
  - 回退：直接从趋势名提取

  **Must NOT do**:
  - 不要生成过泛关键词（如 "the", "is"）
  - 不要包含政治/敏感话题

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []
  - **Reason**: LLM prompt 工程

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 4
  - **Blocked By**: Task 1, Task 2

  **References**:
  - `src/llm/client.ts` - LLM 调用方式
  - `src/llm/reply-generator.ts` - prompt 模式参考

  **Acceptance Criteria**:
  - [ ] 返回 5-10 个关键词
  - [ ] 关键词不包含特殊字符
  - [ ] LLM 失败时回退到趋势名提取

  **QA Scenarios**:
  ```
  Scenario: LLM 生成关键词成功
    Tool: Bash
    Steps:
      1. 准备测试趋势数据
      2. 调用 generateKeywords()
      3. 验证返回 5-10 个关键词
    Expected Result: 返回有效关键词数组
    Evidence: .sisyphus/evidence/task-3-keywords-success.log

  Scenario: LLM 失败回退
    Tool: Bash
    Steps:
      1. 设置错误 LLM API Key
      2. 调用 generateKeywords()
    Expected Result: 返回从趋势名提取的关键词
    Evidence: .sisyphus/evidence/task-3-keywords-fallback.log
  ```

  **Commit**: YES
  - Message: `feat(search): add LLM keyword generator`
  - Files: `src/search/keyword-generator.ts`

---

- [ ] 4. 搜索流程集成

  **What to do**:
  - 更新 `src/search/twitter-search.ts`
  - 添加 `buildDynamicQuery(keywords: string[])` 方法
  - 更新 `src/orchestrator/orchestrator.ts`
  - 集成 Trends → Cache → LLM → Search 流程
  - 添加成本追踪日志

  **Must NOT do**:
  - 不要修改现有的过滤逻辑
  - 不要改变 dry-run 行为

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []
  - **Reason**: 集成现有模块

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: F1
  - **Blocked By**: Task 3

  **References**:
  - `src/orchestrator/orchestrator.ts` - 现有流程
  - `src/search/twitter-search.ts` - 现有搜索

  **Acceptance Criteria**:
  - [ ] 首次运行触发 Trends API 调用
  - [ ] 1 小时内再次运行使用缓存
  - [ ] 日志显示成本信息
  - [ ] `bun src/cli/runner.ts --once` 正常执行

  **QA Scenarios**:
  ```
  Scenario: 完整流程运行
    Tool: Bash
    Steps:
      1. 删除旧缓存
      2. 运行 bun src/cli/runner.ts --once --max-replies 1
      3. 检查日志是否显示 "Fetching fresh trends"
    Expected Result: Trends 调用 + 搜索 + 回复
    Evidence: .sisyphus/evidence/task-4-full-run.log

  Scenario: 缓存命中运行
    Tool: Bash
    Steps:
      1. 确保缓存存在且未过期
      2. 运行 bun src/cli/runner.ts --once --max-replies 1
      3. 检查日志是否显示 "Using cached trends"
    Expected Result: 无 Trends API 调用
    Evidence: .sisyphus/evidence/task-4-cache-run.log
  ```

  **Commit**: YES
  - Message: `feat(orchestrator): integrate Trends + LLM search`
  - Files: `src/orchestrator/orchestrator.ts`, `src/search/twitter-search.ts`

---

## Final Verification Wave (MANDATORY)

- [ ] F1. **End-to-End Test** — `unspecified-high`
  运行完整流程，验证：
  1. Trends API 调用成功
  2. 关键词生成有效
  3. 搜索返回高质量推文
  4. 成本日志正确
  Output: `Trends [OK] | Keywords [OK] | Search [OK] | VERDICT: APPROVE`

---

## Commit Strategy

- **1**: `feat(twitter): add Trends API client` — src/twitter/trends-client.ts
- **2**: `feat(utils): add trends cache with 1h TTL` — src/utils/trends-cache.ts
- **3**: `feat(search): add LLM keyword generator` — src/search/keyword-generator.ts
- **4**: `feat(orchestrator): integrate Trends + LLM search` — src/orchestrator/orchestrator.ts, src/search/twitter-search.ts

---

## Success Criteria

### Verification Commands
```bash
bun test                                    # Expected: all pass
bun src/cli/runner.ts --once --max-replies 3  # Expected: published >= 0
```

### Final Checklist
- [ ] Trends API 集成完成
- [ ] 1 小时缓存工作正常
- [ ] LLM 关键词生成有效
- [ ] 搜索推文质量提升
- [ ] 成本追踪日志可见
- [ ] 所有测试通过

---

## Cost Analysis

| 操作 | 频率 | 单价 | 月成本 |
|-----|------|------|-------|
| Trends API | 24 次/天 | $0.01 | $7.20 |
| LLM 关键词 | 24 次/天 | ~$0.001 | $0.72 |
| **总计** | - | - | **~$8/月** |

对比固定 $100/月 Basic tier，节省 **92%**。

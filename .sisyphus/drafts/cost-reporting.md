# Draft: 成本汇报系统

## 需求 (confirmed)

- 每次执行后汇报 X API 总消费金额
- 汇报 LLM token 消耗（输入/输出）
- 如果 X API 有消费金额 API 就调用，没有就统计估算

## 技术决策

- X API **没有实时计费 API**，必须本地估算
- 使用内存追踪器收集运行期间所有 API 调用
- 运行结束时生成详细报告并输出

## 研究发现

### X API v2 定价（2026年2月起）

来源：https://developer.x.com/en/products/twitter-api

按需付费模式单价：

- Posts 读取（search）：$0.005/篇
- Users 查询（getUser）：$0.010/人
- Manage Posts 创建（postReply）：$0.010/次（仅真实发布，不含 dry-run）
- Trends 查询：$0.010/次

### LLM 定价（per 1M tokens）

- gpt-4o-mini: $0.15 input / $0.60 output
- gpt-4o: $2.50 input / $10.00 output
- gpt-4-turbo: $10.00 input / $30.00 output
- gpt-3.5-turbo: $0.50 input / $1.50 output

### 现有代码分析

- `src/stats/collector.ts`: StatsCollector 类已存在但**未被使用**
- `src/llm/client.ts:71`: 返回 `tokensUsed` 但被忽略
- `src/llm/reply-generator.ts`: 不返回 token 信息
- `src/orchestrator/orchestrator.ts`: 没有成本追踪
- `src/cli/runner.ts`: 没有成本汇报

## 范围边界

- IN:
  - 新建成本追踪器（内存）
  - 集成到 orchestrator
  - 运行结束输出详细报告
  - 支持 X API + LLM 双重统计
- OUT:
  - 不修改现有数据库结构（stats 表够用）
  - 不实现持久化（仅运行时追踪）

## 待确认问题

- [x] X API 是否有计费 API？→ 无
- [x] 如何获取 LLM token 使用量？→ 从 OpenAI 响应 usage 字段

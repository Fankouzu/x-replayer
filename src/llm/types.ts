import type { Tweet } from '../twitter/types';

export type ReplyStrategy = 'AGREE_SHORT' | 'SUPPLEMENT' | 'QUESTION' | 'DEBATE' | 'DISCUSS_DEEP';

export interface LLMConfig {
  apiKey: string;
  baseURL?: string;
  model?: string;
  timeout?: number;
}

export interface GenerateReplyOptions {
  tweet: Tweet;
  strategy: ReplyStrategy;
  maxRetries?: number;
}

export interface StrategySelectionOptions {
  tweet: Tweet;
}

export interface LLMResponse {
  content: string;
  strategy: ReplyStrategy;
  tokensUsed?: number;
}

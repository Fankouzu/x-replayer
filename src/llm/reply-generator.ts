import { LLMClient } from './client';
import type { ReplyStrategy } from './types';
import type { Tweet } from '../twitter/types';
import { logger } from '../utils/logger';

const CONSTRAINTS: Record<ReplyStrategy, { max: number; min: number }> = {
  AGREE_SHORT: { max: 30, min: 1 },
  SUPPLEMENT: { max: 100, min: 30 },
  QUESTION: { max: 280, min: 10 },
  DEBATE: { max: 280, min: 20 },
  DISCUSS_DEEP: { max: 280, min: 100 },
};

export class ReplyGenerator {
  constructor(private llm: LLMClient) {}
  
  async generate(tweet: Tweet): Promise<{ content: string; strategy: ReplyStrategy }> {
    const strategy = await this.llm.selectStrategy(tweet);
    logger.info('Selected strategy', { tweet_id: tweet.id, strategy });
    
    const res = await this.llm.generateReply({ tweet, strategy });
    let content = res.content.trim();
    if (content.length > 280) content = content.slice(0, 277) + '...';
    
    if (strategy === 'QUESTION' && !content.includes('?') && !content.includes('？')) {
      logger.warn('QUESTION missing ?', { content });
    }
    return { content, strategy };
  }
}

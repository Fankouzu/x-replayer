import type { Tweet, TwitterUser } from '../twitter/types';
import type { Config } from '../config/schema';
import { logger } from '../utils/logger';

export interface FilterResult { passed: boolean; reason?: string; }

export class TweetFilter {
  constructor(private config: Config) {}
  
  async filter(tweet: Tweet, author?: TwitterUser): Promise<FilterResult> {
    if (tweet.public_metrics.like_count < this.config.search.minLikes) {
      return { passed: false, reason: `likes < ${this.config.search.minLikes}` };
    }
    if (tweet.public_metrics.retweet_count < this.config.search.minRetweets) {
      return { passed: false, reason: `retweets < ${this.config.search.minRetweets}` };
    }
    if (author) {
      if (author.followers_count < this.config.search.minFollowers) {
        return { passed: false, reason: `followers < ${this.config.search.minFollowers}` };
      }
      const ageDays = (Date.now() - new Date(author.created_at).getTime()) / 86400000;
      if (ageDays < 30) return { passed: false, reason: 'account_age < 30 days' };
      if (author.following_count / Math.max(author.followers_count, 1) > 10) {
        return { passed: false, reason: 'following/followers ratio > 10' };
      }
    }
    return { passed: true };
  }
  
  async filterBatch(tweets: Tweet[], getAuthor: (id: string) => Promise<TwitterUser | undefined>): Promise<{ passed: Tweet[]; rejected: { tweet: Tweet; reason: string }[] }> {
    const passed: Tweet[] = [], rejected: { tweet: Tweet; reason: string }[] = [];
    const reasonCounts: Map<string, number> = new Map();
    
    for (const tweet of tweets) {
      const result = await this.filter(tweet, await getAuthor(tweet.author_id));
      result.passed ? passed.push(tweet) : rejected.push({ tweet, reason: result.reason! });
      if (!result.passed) {
        reasonCounts.set(result.reason!, (reasonCounts.get(result.reason!) ?? 0) + 1);
      }
    }
    
    // Log rejection reasons summary
    if (rejected.length > 0) {
      logger.warn('Filter rejection summary', {
        total: tweets.length,
        passed: passed.length,
        rejected: rejected.length,
        reasons: Object.fromEntries(reasonCounts)
      });
    }
    
    return { passed, rejected };
  }
}

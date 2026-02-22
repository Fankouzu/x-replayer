import { TwitterClient } from '../twitter/client';
import type { Tweet } from '../twitter/types';
import type { Config } from '../config/schema';

export class TwitterSearch {
  constructor(private client: TwitterClient, private config: Config) {}
  
  buildSearchQuery(): string {
    const { keywords, hashtags } = this.config.search;
    // Use OR between keywords and hashtags - don't require both
    const allTerms = [...keywords, ...hashtags];
    return `(${allTerms.join(' OR ')}) -is:retweet -is:reply lang:en`;
  }
  
  async searchHotTweets(maxResults = 50): Promise<Tweet[]> {
    return this.client.searchTweets(this.buildSearchQuery(), { maxResults, sortOrder: 'relevancy' });
  }

  buildDynamicQuery(keywords: string[]): string {
    const keywordQuery = keywords.slice(0, 8).map(k => `"${k}"`).join(' OR ');
    return `(${keywordQuery}) -is:retweet -is:reply lang:en`;
  }

  async searchWithKeywords(keywords: string[], maxResults = 50): Promise<Tweet[]> {
    return this.client.searchTweets(this.buildDynamicQuery(keywords), { maxResults, sortOrder: 'relevancy' });
  }
}

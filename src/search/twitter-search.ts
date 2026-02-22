import { TwitterClient } from '../twitter/client';
import type { Tweet } from '../twitter/types';
import type { Config } from '../config/schema';

export class TwitterSearch {
  constructor(private client: TwitterClient, private config: Config) {}
  
  buildSearchQuery(): string {
    const { keywords, hashtags } = this.config.search;
    const kw = keywords.join(' OR ');
    const ht = hashtags.join(' OR ');
    return `(${kw}) (${ht}) -is:retweet -is:reply`;
  }
  
  async searchHotTweets(maxResults = 50): Promise<Tweet[]> {
    return this.client.searchTweets(this.buildSearchQuery(), { maxResults, sortOrder: 'relevancy' });
  }
}

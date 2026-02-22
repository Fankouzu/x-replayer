import { TwitterApi } from 'twitter-api-v2';
import type { UserV2 } from 'twitter-api-v2';
import type { Tweet, TwitterUser, SearchOptions, ReplyResult } from './types';

export interface TwitterClientConfig {
  bearerToken: string;
  // OAuth 1.0a (发推需要)
  consumerKey?: string;
  consumerSecret?: string;
  accessToken?: string;
  accessTokenSecret?: string;
  // OAuth 2.0 (可选)
  clientId?: string;
  clientSecret?: string;
}

export class TwitterClient {
  private client: TwitterApi;
  private readOnlyClient: TwitterApi;

  constructor(config: TwitterClientConfig) {
    // For write access (OAuth 1.0a)
    // 需要完整的 OAuth 1.0a 凭证: Consumer Key, Consumer Secret, Access Token, Access Token Secret
    if (config.consumerKey && config.consumerSecret && config.accessToken && config.accessTokenSecret) {
      this.client = new TwitterApi({
        appKey: config.consumerKey,
        appSecret: config.consumerSecret,
        accessToken: config.accessToken,
        accessSecret: config.accessTokenSecret,
      });
    } else {
      // Fallback to read-only if write creds missing
      this.client = new TwitterApi(config.bearerToken);
    }
    
    // Always have a read-only client for search
    this.readOnlyClient = new TwitterApi(config.bearerToken);
  }

  private async withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      if (error.code === 429 && retries > 0) {
        console.warn(`Rate limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, delay * 2);
      }
      console.error('Twitter API Error:', error);
      throw error;
    }
  }

  async searchTweets(query: string, options: SearchOptions = {}): Promise<Tweet[]> {
    return this.withRetry(async () => {
      const result = await this.readOnlyClient.v2.search(query, {
        max_results: options.maxResults || 10,
        start_time: options.startTime,
        sort_order: options.sortOrder,
        'tweet.fields': ['author_id', 'created_at', 'public_metrics', 'lang'],
        expansions: ['author_id'],
      });

      const tweets: Tweet[] = [];
      for (const tweet of result.tweets) {
        const author = result.includes?.users?.find(u => u.id === tweet.author_id);
        tweets.push({
          id: tweet.id,
          text: tweet.text,
          author_id: tweet.author_id!,
          author_username: author?.username,
          public_metrics: {
            like_count: tweet.public_metrics?.like_count || 0,
            retweet_count: tweet.public_metrics?.retweet_count || 0,
            reply_count: tweet.public_metrics?.reply_count || 0,
            quote_count: tweet.public_metrics?.quote_count || 0,
          },
          created_at: tweet.created_at!,
          lang: tweet.lang,
        });
      }
      return tweets;
    });
  }

  async postReply(tweetId: string, text: string): Promise<ReplyResult> {
    try {
      const result = await this.withRetry(() => 
        this.client.v2.reply(text, tweetId)
      );
      return {
        success: true,
        replyId: result.data.id,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Unknown error occurred while posting reply',
      };
    }
  }

  async getUser(userId: string): Promise<TwitterUser> {
    return this.withRetry(async () => {
      const result = await this.readOnlyClient.v2.user(userId, {
        'user.fields': ['created_at', 'description', 'profile_image_url', 'public_metrics'],
      });
      return this.mapUser(result.data);
    });
  }

  async getMe(): Promise<TwitterUser> {
    return this.withRetry(async () => {
      const result = await this.client.v2.me({
        'user.fields': ['created_at', 'description', 'profile_image_url', 'public_metrics'],
      });
      return this.mapUser(result.data);
    });
  }

  private mapUser(user: UserV2): TwitterUser {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      followers_count: user.public_metrics?.followers_count || 0,
      following_count: user.public_metrics?.following_count || 0,
      tweet_count: user.public_metrics?.tweet_count || 0,
      created_at: user.created_at!,
      profile_image_url: user.profile_image_url,
    };
  }
}

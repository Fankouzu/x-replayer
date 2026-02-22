export interface Tweet {
  id: string;
  text: string;
  author_id: string;
  author_username?: string;
  public_metrics: {
    like_count: number;
    retweet_count: number;
    reply_count: number;
    quote_count: number;
  };
  created_at: string;
  lang?: string;
}

export interface TwitterUser {
  id: string;
  username: string;
  name: string;
  followers_count: number;
  following_count: number;
  tweet_count: number;
  created_at: string;
  profile_image_url?: string;
}

export interface SearchOptions {
  maxResults?: number;
  startTime?: string;
  sortOrder?: 'recency' | 'relevancy';
}

export interface ReplyResult {
  success: boolean;
  replyId?: string;
  error?: string;
}

export type ReplyStrategy = 'AGREE_SHORT' | 'SUPPLEMENT' | 'QUESTION' | 'DEBATE' | 'DISCUSS_DEEP';

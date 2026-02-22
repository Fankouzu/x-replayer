export type ReplyType = 'AGREE_SHORT' | 'SUPPLEMENT' | 'QUESTION' | 'DEBATE' | 'DISCUSS_DEEP';

export interface Reply {
  id?: number;
  tweet_id: string;
  author_id: string;
  author_username?: string;
  reply_text: string;
  reply_type: ReplyType;
  lang: string;
  created_at?: string;
}

export interface DedupWindow {
  id?: number;
  author_id: string;
  window_start: string;
  window_end: string;
  last_reply_at?: string;
}

export type RunStatus = 'running' | 'completed' | 'failed';

export interface Run {
  id?: number;
  run_id: string;
  started_at: string;
  finished_at?: string;
  status: RunStatus;
  stats_json?: string;
}

export interface DailyStats {
  id?: number;
  date: string;
  replies_count: number;
  api_calls_count: number;
  estimated_cost: number;
  updated_at?: string;
}

import { Database } from 'bun:sqlite';
import { TwitterClient } from '../twitter/client';
import type { Tweet } from '../twitter/types';
import type { ReplyStrategy } from '../llm/types';
import type { Config } from '../config/schema';
import { logger } from '../utils/logger';

export interface PublishResult {
  success: boolean;
  replyId?: string;
  skipped?: boolean;
  reason?: string;
  simulated?: boolean;
}

export class ReplyPublisher {
  constructor(
    private client: TwitterClient,
    private db: Database,
    private config: Config,
  ) {}

  async publish(tweet: Tweet, content: string, strategy: ReplyStrategy): Promise<PublishResult> {
    const { dryRun, maxRepliesPerDay } = this.config.bot;

    // Daily limit
    const today = new Date().toISOString().split('T')[0];
    const count = this.db
      .query<{ c: number }, any>('SELECT COUNT(*) as c FROM replies WHERE date(created_at) = ?')
      .get(today);
    if ((count?.c || 0) >= maxRepliesPerDay) {
      return { success: false, skipped: true, reason: 'daily_limit' };
    }

    // Idempotency
    if (this.db.query('SELECT 1 FROM replies WHERE tweet_id = ?').get(tweet.id)) {
      return { success: false, skipped: true, reason: 'already_replied' };
    }

    // Publish
    let replyId: string | undefined;
    if (dryRun) {
      replyId = `dry-run-${Date.now()}`;
      logger.info('DRY RUN publish', { tweet_id: tweet.id });
    } else {
      const res = await this.client.postReply(tweet.id, content);
      if (!res.success) return { success: false, reason: res.error };
      replyId = res.replyId;
    }

    // Record
    this.db
      .prepare(
        'INSERT INTO replies (tweet_id, author_id, author_username, reply_text, reply_type, lang) VALUES (?,?,?,?,?,?)',
      )
      .run(
        tweet.id,
        tweet.author_id,
        tweet.author_username || '',
        content,
        strategy,
        tweet.lang || 'en',
      );

    logger.info('Published', { tweet_id: tweet.id, replyId, dryRun });
    return { success: true, replyId, simulated: dryRun };
  }
}

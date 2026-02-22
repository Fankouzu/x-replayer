import { Database } from 'bun:sqlite';
import { TwitterClient } from '../twitter/client';
import { LLMClient } from '../llm/client';
import { TwitterSearch } from '../search/twitter-search';
import { TweetFilter } from '../search/filter';
import { ReplyGenerator } from '../llm/reply-generator';
import { ReplyPublisher } from '../publisher/reply-publisher';
import { ContentSafetyChecker } from '../safety/content-checker';
import { DedupManager } from '../storage/dedup-manager';
import type { Config } from '../config/schema';
import { logger } from '../utils/logger';

export interface RunResult {
  runId: string;
  searched: number;
  filtered: number;
  generated: number;
  published: number;
  skipped: { reason: string; count: number }[];
}

export class Orchestrator {
  private search: TwitterSearch;
  private filter: TweetFilter;
  private generator: ReplyGenerator;
  private publisher: ReplyPublisher;
  private safety: ContentSafetyChecker;
  private dedup: DedupManager;

  constructor(
    private twitterClient: TwitterClient,
    llmClient: LLMClient,
    db: Database,
    private config: Config
  ) {
    this.search = new TwitterSearch(twitterClient, config);
    this.filter = new TweetFilter(config);
    this.generator = new ReplyGenerator(llmClient);
    this.publisher = new ReplyPublisher(twitterClient, db, config);
    this.safety = new ContentSafetyChecker();
    this.dedup = new DedupManager(db, config);
  }

  async run(maxReplies?: number): Promise<RunResult> {
    const runId = `run-${Date.now()}`;
    const limit = maxReplies ?? this.config.bot.maxRepliesPerRun;
    const skipped: Map<string, number> = new Map();
    
    logger.info('Starting run', { runId, maxReplies: limit });

    // 1. Search
    const tweets = await this.search.searchHotTweets(100);
    logger.info('Search complete', { count: tweets.length });

    // 2. Filter + Dedup
    const { passed: filtered } = await this.filter.filterBatch(tweets, async (id) => {
      try { return await this.twitterClient.getUser(id); } catch { return undefined; }
    });
    
    const candidates = filtered.filter(t => !this.dedup.isInWindow(t.author_id));
    logger.info('Filter complete', { passed: candidates.length, filtered: filtered.length });

    // 3-6. Generate → Safety → Publish loop
    let published = 0;
    for (const tweet of candidates) {
      if (published >= limit) break;
      
      const safety = this.safety.checkTweet(tweet);
      if (!safety.safe) { skipped.set(safety.reason!, (skipped.get(safety.reason!) ?? 0) + 1); continue; }
      
      const { content, strategy } = await this.generator.generate(tweet);
      const replySafety = this.safety.checkReply(content);
      if (!replySafety.safe) { skipped.set(replySafety.reason!, (skipped.get(replySafety.reason!) ?? 0) + 1); continue; }
      
      const result = await this.publisher.publish(tweet, content, strategy);
      if (result.success) {
        this.dedup.markAuthorReplied(tweet.author_id);
        published++;
      } else if (result.skipped) {
        skipped.set(result.reason!, (skipped.get(result.reason!) ?? 0) + 1);
      }
    }

    logger.info('Run complete', { runId, published });
    return {
      runId,
      searched: tweets.length,
      filtered: candidates.length,
      generated: published,
      published,
      skipped: Array.from(skipped.entries()).map(([reason, count]) => ({ reason, count }))
    };
  }
}

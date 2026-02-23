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
import { TrendsClient } from '../twitter/trends-client';
import { TrendsCache } from '../utils/trends-cache';
import { KeywordGenerator } from '../search/keyword-generator';

export interface RunResult {
  runId: string;
  searched: number;
  filtered: number;
  generated: number;
  published: number;
  simulated: number;
  skipped: { reason: string; count: number }[];
}

export class Orchestrator {
  private search: TwitterSearch;
  private filter: TweetFilter;
  private generator: ReplyGenerator;
  private publisher: ReplyPublisher;
  private safety: ContentSafetyChecker;
  private dedup: DedupManager;
  private trendsClient: TrendsClient;
  private trendsCache: TrendsCache;
  private keywordGenerator: KeywordGenerator;

  constructor(
    private twitterClient: TwitterClient,
    llmClient: LLMClient,
    db: Database,
    private config: Config,
  ) {
    this.search = new TwitterSearch(twitterClient, config);
    this.filter = new TweetFilter(config);
    this.generator = new ReplyGenerator(llmClient);
    this.publisher = new ReplyPublisher(twitterClient, db, config);
    this.safety = new ContentSafetyChecker();
    this.dedup = new DedupManager(db, config);
    this.trendsClient = new TrendsClient();
    this.trendsCache = new TrendsCache();
    this.keywordGenerator = new KeywordGenerator(llmClient);
  }

  async run(maxReplies?: number): Promise<RunResult> {
    const runId = `run-${Date.now()}`;
    const limit = maxReplies ?? this.config.bot.maxRepliesPerRun;
    const skipped: Map<string, number> = new Map();

    logger.info('Starting run', { runId, maxReplies: limit });

    // 1. Get trends (with caching)
    let keywords: string[];
    const cacheData = await this.trendsCache.get();

    if (cacheData && !this.trendsCache.isExpired(cacheData)) {
      logger.info('Using cached trends', {
        age: Math.round((Date.now() - cacheData.timestamp) / 60000) + 'min',
      });
      keywords = cacheData.keywords;
    } else {
      logger.info('Fetching fresh trends', { cost: '$0.01' });
      const trends = await this.trendsClient.getTrends(1); // WOEID 1 = Worldwide
      keywords = await this.keywordGenerator.generate(trends);
      await this.trendsCache.set({ timestamp: Date.now(), trends, keywords });
      logger.info('Trends cached', { keywordCount: keywords.length });
    }

    // Fallback to static keywords if empty
    if (keywords.length === 0) {
      keywords = [...this.config.search.keywords, ...this.config.search.hashtags];
      logger.warn('Using fallback static keywords', { keywords });
    }

    // 2. Search with dynamic keywords
    const tweets = await this.search.searchWithKeywords(keywords, 100);
    logger.info('Search complete', { count: tweets.length, keywordCount: keywords.length });

    // Debug: Log engagement distribution
    if (tweets.length > 0) {
      const likesDist = tweets.map((t) => t.public_metrics.like_count).sort((a, b) => b - a);
      const topLikes = likesDist.slice(0, 10);
      const avgLikes = Math.round(likesDist.reduce((a, b) => a + b, 0) / likesDist.length);
      logger.info('Search engagement stats', {
        top10Likes: topLikes,
        avgLikes,
        with10Plus: likesDist.filter((l) => l >= 10).length,
        with5Plus: likesDist.filter((l) => l >= 5).length,
        with1Plus: likesDist.filter((l) => l >= 1).length,
      });
    }

    // 2. Filter + Dedup
    const { passed: filtered } = await this.filter.filterBatch(tweets, async (id) => {
      try {
        return await this.twitterClient.getUser(id);
      } catch {
        return undefined;
      }
    });

    const candidates = filtered.filter((t) => !this.dedup.isInWindow(t.author_id));
    logger.info('Filter complete', { passed: candidates.length, filtered: filtered.length });

    // 3-6. Generate → Safety → Publish loop
    let generated = 0;
    let published = 0;
    let simulated = 0;
    for (const tweet of candidates) {
      if (published + simulated >= limit) break;

      const safety = this.safety.checkTweet(tweet);
      if (!safety.safe) {
        skipped.set(safety.reason!, (skipped.get(safety.reason!) ?? 0) + 1);
        continue;
      }

      const { content, strategy } = await this.generator.generate(tweet);
      const replySafety = this.safety.checkReply(content);
      if (!replySafety.safe) {
        skipped.set(replySafety.reason!, (skipped.get(replySafety.reason!) ?? 0) + 1);
        continue;
      }
      generated++;

      const result = await this.publisher.publish(tweet, content, strategy);
      if (result.success) {
        this.dedup.markAuthorReplied(tweet.author_id);
        if (result.simulated) {
          simulated++;
        } else {
          published++;
        }
      } else if (result.skipped) {
        skipped.set(result.reason!, (skipped.get(result.reason!) ?? 0) + 1);
      }
    }

    logger.info('Run complete', { runId, generated, published, simulated });
    return {
      runId,
      searched: tweets.length,
      filtered: candidates.length,
      generated,
      published,
      simulated,
      skipped: Array.from(skipped.entries()).map(([reason, count]) => ({ reason, count })),
    };
  }
}

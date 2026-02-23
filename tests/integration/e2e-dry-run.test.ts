import { test, expect, describe, beforeEach, afterEach } from 'bun:test';
import { Database } from 'bun:sqlite';
import { Orchestrator } from '../../src/orchestrator/orchestrator';
import { TwitterClient } from '../../src/twitter/client';
import { LLMClient } from '../../src/llm/client';
import type { SearchOptions, Tweet } from '../../src/twitter/types';
import type { GenerateReplyOptions, ReplyStrategy } from '../../src/llm/types';

// Mock clients
class MockTwitterClient extends TwitterClient {
  override async searchTweets(_query: string, _options: SearchOptions = {}): Promise<Tweet[]> {
    return [
      {
        id: '1',
        text: 'AI is amazing',
        author_id: 'user1',
        public_metrics: { like_count: 100, retweet_count: 50, reply_count: 10, quote_count: 5 },
        lang: 'en',
        created_at: new Date().toISOString(),
      },
      {
        id: '2',
        text: 'Web3 revolution',
        author_id: 'user2',
        public_metrics: { like_count: 200, retweet_count: 80, reply_count: 20, quote_count: 8 },
        lang: 'en',
        created_at: new Date().toISOString(),
      },
    ];
  }
  override async getUser(id: string) {
    return {
      id,
      username: 'test',
      name: 'Test',
      followers_count: 5000,
      following_count: 500,
      created_at: '2020-01-01',
      tweet_count: 100,
    };
  }
  override async postReply() {
    return { success: true, replyId: 'mock-reply' };
  }
}

class MockLLMClient extends LLMClient {
  override async selectStrategy(_tweet: Tweet): Promise<ReplyStrategy> {
    return 'AGREE_SHORT';
  }
  override async generateReply(_options: GenerateReplyOptions) {
    return { content: 'Great point!', strategy: 'AGREE_SHORT' as const, tokensUsed: 50 };
  }
}

describe('E2E Dry Run', () => {
  let db: Database;

  beforeEach(() => {
    db = new Database(':memory:');
    db.run(
      `CREATE TABLE replies (id INTEGER PRIMARY KEY, tweet_id TEXT UNIQUE, author_id TEXT, author_username TEXT, reply_text TEXT, reply_type TEXT, lang TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    );
    db.run(
      `CREATE TABLE dedup_windows (id INTEGER PRIMARY KEY, author_id TEXT, window_start TEXT, window_end TEXT, last_reply_at TEXT, UNIQUE(author_id, window_start))`,
    );
  });

  afterEach(() => {
    db.close();
  });

  test('dry-run produces candidates without posting', async () => {
    const config = {
      twitter: { bearerToken: 'mock' },
      llm: { apiKey: 'mock' },
      database: { path: ':memory:' },
      bot: { dryRun: true, maxRepliesPerRun: 5, maxRepliesPerDay: 50, dedupWindowDays: 7 },
      search: {
        minLikes: 10,
        minRetweets: 5,
        minFollowers: 1000,
        keywords: ['AI'],
        hashtags: ['#AI'],
      },
    } as any;

    const twitter = new MockTwitterClient({ bearerToken: 'mock' });
    const llm = new MockLLMClient({ apiKey: 'mock' });
    const orchestrator = new Orchestrator(twitter as any, llm as any, db, config);

    const result = await orchestrator.run(2);

    expect(result.searched).toBeGreaterThan(0);
    expect(result.simulated).toBeGreaterThan(0);
    expect(result.published).toBe(0);
    expect(result.runId).toMatch(/^run-/);
  }, 30000);

  test('respects max-replies limit', async () => {
    const config = {
      twitter: { bearerToken: 'mock' },
      llm: { apiKey: 'mock' },
      database: { path: ':memory:' },
      bot: { dryRun: true, maxRepliesPerRun: 1, maxRepliesPerDay: 50, dedupWindowDays: 7 },
      search: {
        minLikes: 10,
        minRetweets: 5,
        minFollowers: 1000,
        keywords: ['AI'],
        hashtags: ['#AI'],
      },
    } as any;

    const twitter = new MockTwitterClient({ bearerToken: 'mock' });
    const llm = new MockLLMClient({ apiKey: 'mock' });
    const orchestrator = new Orchestrator(twitter as any, llm as any, db, config);

    const result = await orchestrator.run(1);
    expect(result.published + result.simulated).toBeLessThanOrEqual(1);
  }, 30000);
});

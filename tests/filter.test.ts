import { test, expect, describe } from 'bun:test';
import { TweetFilter } from '../src/search/filter';
import type { Tweet, TwitterUser } from '../src/twitter/types';

const mockConfig = {
  search: { minLikes: 10, minRetweets: 5, minFollowers: 1000, keywords: [], hashtags: [] }
} as any;

describe('TweetFilter', () => {
  const filter = new TweetFilter(mockConfig);
  
  test('rejects low likes', async () => {
    const tweet = { id: '1', public_metrics: { like_count: 5, retweet_count: 10 } } as Tweet;
    const result = await filter.filter(tweet);
    expect(result.passed).toBe(false);
    expect(result.reason).toContain('likes');
  });
  
  test('rejects low retweets', async () => {
    const tweet = { id: '1', public_metrics: { like_count: 15, retweet_count: 2 } } as Tweet;
    const result = await filter.filter(tweet);
    expect(result.passed).toBe(false);
    expect(result.reason).toContain('retweets');
  });
  
  test('rejects low followers', async () => {
    const tweet = { id: '1', public_metrics: { like_count: 15, retweet_count: 10 } } as Tweet;
    const author = { followers_count: 500, created_at: '2020-01-01', following_count: 100 } as TwitterUser;
    const result = await filter.filter(tweet, author);
    expect(result.passed).toBe(false);
    expect(result.reason).toContain('followers');
  });
  
  test('rejects young account', async () => {
    const tweet = { id: '1', public_metrics: { like_count: 15, retweet_count: 10 } } as Tweet;
    const author = { followers_count: 5000, created_at: new Date().toISOString(), following_count: 100 } as TwitterUser;
    const result = await filter.filter(tweet, author);
    expect(result.passed).toBe(false);
    expect(result.reason).toContain('30 days');
  });
  
  test('passes valid tweet', async () => {
    const tweet = { id: '1', public_metrics: { like_count: 50, retweet_count: 20 } } as Tweet;
    const author = { followers_count: 5000, created_at: '2020-01-01', following_count: 500 } as TwitterUser;
    const result = await filter.filter(tweet, author);
    expect(result.passed).toBe(true);
  });
});

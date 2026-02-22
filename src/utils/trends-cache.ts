import { logger } from './logger';

export interface Trend {
  trend_name: string;
  tweet_count?: number;
}

export interface TrendsCacheData {
  timestamp: number;
  trends: Trend[];
  keywords: string[];
}

const ONE_HOUR_MS = 3600000;

export class TrendsCache {
  constructor(private cachePath: string = 'data/trends-cache.json') {}

  /**
   * Get trends from cache file
   * Returns null if cache is missing, invalid, or expired
   */
  async get(): Promise<TrendsCacheData | null> {
    try {
      const file = Bun.file(this.cachePath);
      if (!(await file.exists())) {
        logger.info('Cache miss', { reason: 'file_not_found' });
        return null;
      }

      const content = await file.text();
      if (!content) {
        logger.info('Cache miss', { reason: 'empty_file' });
        return null;
      }

      const data = JSON.parse(content) as TrendsCacheData;
      
      if (this.isExpired(data)) {
        logger.info('Cache miss', { reason: 'expired', age: this.getAge(data.timestamp) });
        return null;
      }

      logger.info('Cache hit', { age: this.getAge(data.timestamp) });
      return data;
    } catch (error) {
      logger.warn('Failed to read trends cache', { 
        error: error instanceof Error ? error.message : String(error) 
      });
      return null;
    }
  }

  /**
   * Save trends to cache file
   */
  async set(data: TrendsCacheData): Promise<void> {
    try {
      await Bun.write(this.cachePath, JSON.stringify(data, null, 2));
      logger.info('Cache updated', { trends_count: data.trends.length });
    } catch (error) {
      logger.error('Failed to write trends cache', { 
        error: error instanceof Error ? error.message : String(error) 
      });
    }
  }

  /**
   * Check if cache data is older than 1 hour
   */
  isExpired(data: TrendsCacheData): boolean {
    return Date.now() - data.timestamp > ONE_HOUR_MS;
  }

  private getAge(timestamp: number): string {
    const ageMs = Date.now() - timestamp;
    const ageMin = Math.floor(ageMs / 60000);
    return `${ageMin}min`;
  }
}

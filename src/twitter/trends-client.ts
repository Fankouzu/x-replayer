import { logger } from '../utils/logger';

export interface Trend {
  trend_name: string;
  tweet_count?: number;
}

export interface TrendsResponse {
  data: Trend[];
}

export class TrendsClient {
  private bearerToken: string;

  constructor(bearerToken?: string) {
    this.bearerToken = bearerToken || process.env.TWITTER_BEARER_TOKEN || '';
    if (!this.bearerToken) {
      throw new Error('TWITTER_BEARER_TOKEN is required for TrendsClient');
    }
  }

  /**
   * Get trends for a specific WOEID
   * @param woeid Window On Earth ID (1 for Worldwide)
   * @returns Array of trends
   */
  async getTrends(woeid: number): Promise<Trend[]> {
    const url = `https://api.x.com/2/trends/by/woeid/${woeid}?max_trends=50&trend.fields=trend_name,tweet_count`;

    try {
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'Content-Type': 'application/json',
        },
      });

      logger.info('X API Trends call', { 
        cost: '$0.01', 
        endpoint: 'trends',
        woeid 
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`X API Error (${response.status}): ${JSON.stringify(errorData)}`);
      }

      const result = (await response.json()) as TrendsResponse;
      return result.data || [];
    } catch (error: any) {
      logger.error('Failed to fetch trends from X API', {
        error: error.message,
        woeid
      });
      throw error;
    }
  }
}

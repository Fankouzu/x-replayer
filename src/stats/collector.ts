import { Database } from 'bun:sqlite';
import { logger } from '../utils/logger';

export interface DailyStats {
  date: string;
  replies_count: number;
  api_calls_count: number;
  estimated_cost: number;
}

export class StatsCollector {
  constructor(private db: Database) {}
  
  recordApiCall(tokensUsed: number, model: string): void {
    // Cost estimation: gpt-4o-mini ~ $0.15/1M input, $0.60/1M output
    const costPerToken = model.includes('gpt-4') ? 0.0000003 : 0.000001;
    const cost = tokensUsed * costPerToken;
    const today = new Date().toISOString().split('T')[0];
    
    try {
      this.db.prepare(`
        INSERT INTO stats (date, api_calls_count, estimated_cost)
        VALUES (?, 1, ?)
        ON CONFLICT(date) DO UPDATE SET
          api_calls_count = api_calls_count + 1,
          estimated_cost = estimated_cost + excluded.estimated_cost,
          updated_at = CURRENT_TIMESTAMP
      `).run(today, cost);
    } catch (error) {
      logger.error('Failed to record API call stats', { error, today, cost });
    }
  }
  
  recordReply(): void {
    const today = new Date().toISOString().split('T')[0];
    try {
      this.db.prepare(`
        INSERT INTO stats (date, replies_count)
        VALUES (?, 1)
        ON CONFLICT(date) DO UPDATE SET
          replies_count = replies_count + 1,
          updated_at = CURRENT_TIMESTAMP
      `).run(today);
    } catch (error) {
      logger.error('Failed to record reply stats', { error, today });
    }
  }
  
  getDailyStats(date?: string): DailyStats | undefined {
    const d = date ?? new Date().toISOString().split('T')[0];
    try {
      return this.db.query<DailyStats, [string]>('SELECT * FROM stats WHERE date = ?').get(d) ?? undefined;
    } catch (error) {
      logger.error('Failed to get daily stats', { error, date: d });
      return undefined;
    }
  }
  
  getStatsRange(startDate: string, endDate: string): DailyStats[] {
    try {
      return this.db.query<DailyStats, [string, string]>(
        'SELECT * FROM stats WHERE date BETWEEN ? AND ? ORDER BY date'
      ).all(startDate, endDate);
    } catch (error) {
      logger.error('Failed to get stats range', { error, startDate, endDate });
      return [];
    }
  }
}

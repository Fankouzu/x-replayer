import { Database } from 'bun:sqlite';
import { logger } from '../utils/logger';
import type { Config } from '../config/schema';

export interface DedupWindow {
  author_id: string;
  window_start: string;
  window_end: string;
  last_reply_at: string;
}

export class DedupManager {
  private db: Database;
  private windowDays: number;
  
  constructor(db: Database, config: Config) {
    this.db = db;
    this.windowDays = config.bot.dedupWindowDays;
  }
  
  /**
   * Check if author is within dedup window (7 days since last reply)
   */
  isInWindow(authorId: string, now: Date = new Date()): boolean {
    const result = this.db.query<DedupWindow, [string, string]>(
      'SELECT * FROM dedup_windows WHERE author_id = ? AND window_end > ? LIMIT 1'
    ).get(authorId, now.toISOString());
    
    if (result) {
      logger.debug('Author in dedup window', { author_id: authorId, window_end: result.window_end });
      return true;
    }
    
    return false;
  }
  
  /**
   * Mark author as replied, opening a new dedup window
   */
  markAuthorReplied(authorId: string, now: Date = new Date()): void {
    const windowStart = now.toISOString();
    const windowEnd = new Date(now.getTime() + this.windowDays * 24 * 60 * 60 * 1000).toISOString();
    
    const stmt = this.db.prepare(`
      INSERT INTO dedup_windows (author_id, window_start, window_end, last_reply_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(author_id, window_start) DO UPDATE SET
        window_end = excluded.window_end,
        last_reply_at = excluded.last_reply_at
    `);
    
    stmt.run(authorId, windowStart, windowEnd, windowStart);
    logger.info('Dedup window created/updated', { author_id: authorId, window_end: windowEnd });
  }
  
  /**
   * Clean up expired dedup windows (older than window period)
   */
  cleanupExpiredWindows(): number {
    const now = new Date().toISOString();
    const result = this.db.run('DELETE FROM dedup_windows WHERE window_end < ?', [now]);
    const deleted = result.changes;
    
    if (deleted > 0) {
      logger.info('Cleaned up expired dedup windows', { count: deleted });
    }
    
    return deleted;
  }
  
  /**
   * Get statistics about dedup windows
   */
  getStats(): { activeWindows: number; oldestWindow: string | null } {
    const countResult = this.db.query<{ count: number }, [string]>(
      'SELECT COUNT(*) as count FROM dedup_windows WHERE window_end > ?'
    ).get(new Date().toISOString());
    
    const oldestResult = this.db.query<{ min: string | null }, []>(
      'SELECT MIN(window_start) as min FROM dedup_windows'
    ).get();
    
    return {
      activeWindows: countResult?.count || 0,
      oldestWindow: oldestResult?.min || null,
    };
  }
}

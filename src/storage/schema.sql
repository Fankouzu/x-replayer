-- replies table: tracks all posted replies
CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tweet_id TEXT NOT NULL UNIQUE,
  author_id TEXT NOT NULL,
  author_username TEXT,
  reply_text TEXT NOT NULL,
  reply_type TEXT NOT NULL,  -- AGREE_SHORT, SUPPLEMENT, QUESTION, DEBATE, DISCUSS_DEEP
  lang TEXT NOT NULL DEFAULT 'en',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- dedup_windows table: 7-day deduplication windows per author
CREATE TABLE IF NOT EXISTS dedup_windows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id TEXT NOT NULL,
  window_start DATETIME NOT NULL,
  window_end DATETIME NOT NULL,
  last_reply_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(author_id, window_start)
);

-- runs table: track each execution
CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,
  started_at DATETIME NOT NULL,
  finished_at DATETIME,
  status TEXT NOT NULL,  -- running, completed, failed
  stats_json TEXT  -- JSON blob of run statistics
);

-- stats table: daily aggregated statistics
CREATE TABLE IF NOT EXISTS stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,  -- YYYY-MM-DD format
  replies_count INTEGER DEFAULT 0,
  api_calls_count INTEGER DEFAULT 0,
  estimated_cost REAL DEFAULT 0.0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_replies_created_at ON replies(created_at);
CREATE INDEX IF NOT EXISTS idx_dedup_windows_author ON dedup_windows(author_id);
CREATE INDEX IF NOT EXISTS idx_dedup_windows_window_end ON dedup_windows(window_end);

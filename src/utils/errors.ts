export class TwitterBotError extends Error {
  constructor(message: string, public override readonly cause?: Error) {
    super(message);
    this.name = 'TwitterBotError';
  }
}

export class TwitterAPIError extends TwitterBotError {
  constructor(message: string, public readonly statusCode?: number, cause?: Error) {
    super(message, cause);
    this.name = 'TwitterAPIError';
  }
}

export class LLMError extends TwitterBotError {
  constructor(message: string, public readonly provider?: string, cause?: Error) {
    super(message, cause);
    this.name = 'LLMError';
  }
}

export class DatabaseError extends TwitterBotError {
  constructor(message: string, cause?: Error) {
    super(message, cause);
    this.name = 'DatabaseError';
  }
}

export class RateLimitError extends TwitterBotError {
  constructor(
    message: string, 
    public readonly retryAfter?: number,
    cause?: Error
  ) {
    super(message, cause);
    this.name = 'RateLimitError';
  }
}

export class ContentSafetyError extends TwitterBotError {
  constructor(message: string, public readonly reason: string, cause?: Error) {
    super(message, cause);
    this.name = 'ContentSafetyError';
  }
}

export class DeduplicationError extends TwitterBotError {
  constructor(message: string, cause?: Error) {
    super(message, cause);
    this.name = 'DeduplicationError';
  }
}

// Error recovery helper
export function isRetryable(error: Error): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof TwitterAPIError && error.statusCode === 429) return true;
  if (error instanceof LLMError) return true;
  return false;
}

// Sleep helper for retries
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

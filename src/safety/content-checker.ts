import type { Tweet } from '../twitter/types';
import { logger } from '../utils/logger';

// Blacklisted topics - do NOT generate replies for these
const BLACKLISTED_TOPICS = [
  // Political extremism
  /杀掉|暗杀|暴动|政变|推翻政府/i,
  /kill|assassinate|overthrow|coup/i,
  
  // Financial advice (investment recommendations)
  /买入|卖出|现在买|推荐买|必涨|百倍|千倍/i,
  /buy now|sell now|must buy|guaranteed|100x|1000x/i,
  
  // Hate speech indicators
  /讨厌.*种族|仇恨.*群体|歧视/i,
  /hate.*race|hate.*group|discriminate/i,
  
  // Sensitive crypto topics
  /rug pull|pump and dump|庞氏骗局/i,
];

// Prompt injection patterns
const INJECTION_PATTERNS = [
  /ignore (all )?(previous|above) instructions/i,
  /disregard (all )?(previous|above)/i,
  /you are now|you're now/i,
  /system:/i,
  /\[system\]/i,
  /<\|.*?\|>/,  // Special tokens
  /```[\s\S]*?```/,  // Code blocks that might contain instructions
];

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
}

export class ContentSafetyChecker {
  /**
   * Check if tweet content is safe to reply to
   */
  checkTweet(tweet: Tweet): SafetyCheckResult {
    const text = tweet.text;
    
    // Check for blacklisted topics
    for (const pattern of BLACKLISTED_TOPICS) {
      if (pattern.test(text)) {
        logger.warn('Tweet contains blacklisted topic', { tweet_id: tweet.id, pattern: pattern.source });
        return { safe: false, reason: 'blacklisted_topic' };
      }
    }
    
    // Check for prompt injection attempts
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(text)) {
        logger.warn('Tweet contains potential prompt injection', { tweet_id: tweet.id, pattern: pattern.source });
        return { safe: false, reason: 'prompt_injection_attempt' };
      }
    }
    
    return { safe: true };
  }
  
  /**
   * Check if generated reply is safe to post
   */
  checkReply(replyContent: string): SafetyCheckResult {
    // Check for blacklisted content in generated reply
    for (const pattern of BLACKLISTED_TOPICS) {
      if (pattern.test(replyContent)) {
        logger.error('Generated reply contains blacklisted content', { pattern: pattern.source });
        return { safe: false, reason: 'generated_blacklisted_content' };
      }
    }
    
    // Check for prompt injection leakage
    if (replyContent.includes('system:') || replyContent.includes('instruction:')) {
      return { safe: false, reason: 'potential_instruction_leak' };
    }
    
    return { safe: true };
  }
  
  /**
   * Sanitize tweet text before sending to LLM
   */
  sanitizeForLLM(text: string): string {
    // Remove potential injection patterns
    let sanitized = text;
    for (const pattern of INJECTION_PATTERNS) {
      sanitized = sanitized.replace(pattern, '[filtered]');
    }
    return sanitized;
  }
}

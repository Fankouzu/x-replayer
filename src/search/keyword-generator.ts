import { LLMClient } from '../llm/client';
import { Trend } from '../twitter/trends-client';
import { logger } from '../utils/logger';

export class KeywordGenerator {
  private llmClient: LLMClient;

  constructor(llmClient: LLMClient) {
    this.llmClient = llmClient;
  }

  /**
   * Generate 5-10 broad keywords from trends using LLM with fallback
   */
  async generate(trends: Trend[]): Promise<string[]> {
    try {
      const keywords = await this.generateWithLLM(trends);
      if (keywords.length > 0) {
        logger.info('Keywords generated via LLM', { count: keywords.length, source: 'llm' });
        return keywords;
      }
    } catch (error: any) {
      logger.warn('LLM keyword generation failed, using fallback', { error: error.message });
    }

    const fallbackKeywords = this.generateFallback(trends);
    logger.info('Keywords generated via fallback', { count: fallbackKeywords.length, source: 'fallback' });
    return fallbackKeywords;
  }

  private async generateWithLLM(trends: Trend[]): Promise<string[]> {
    // Accessing the private client property of LLMClient as per instructions
    // "Direct access: use OpenAI SDK directly"
    const client = (this.llmClient as any).client;
    const model = (this.llmClient as any).model;

    const prompt = `You are a Twitter search expert. Given these trending topics, generate 5-10 BROAD search keywords that will find engaging tweets.

TRENDING TOPICS:
${trends.slice(0, 20).map(t => `- ${t.trend_name}${t.tweet_count ? ` (${t.tweet_count.toLocaleString()} tweets)` : ''}`).join('\n')}

REQUIREMENTS:
1. Focus on tech/AI/crypto/Web3 if present in trends
2. Use BROAD terms (not specific hashtags) - e.g., "artificial intelligence" not "#AI"
3. Include some general engagement magnets like "breaking", "announcement", "launch"
4. Avoid political/controversial topics
5. Prioritize topics that interest tech-savvy audiences

OUTPUT FORMAT (JSON array of strings only):
["keyword1", "keyword2", "keyword3", ...]`;

    const response = await client.chat.completions.create({
      model: model,
      messages: [
        {
          role: 'system',
          content: 'You are a Twitter search expert. Return ONLY a JSON array of strings.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message.content;
    if (!content) return [];

    try {
      const parsed = JSON.parse(content);
      const keywords = Array.isArray(parsed) ? parsed : (parsed.keywords || Object.values(parsed)[0]);
      
      if (!Array.isArray(keywords)) return [];

      return keywords
        .filter((kw: any) => typeof kw === 'string')
        .filter((kw: string) => this.isValidKeyword(kw))
        .slice(0, 10);
    } catch (e) {
      logger.error('Failed to parse LLM response for keywords', { content });
      return [];
    }
  }

  private generateFallback(trends: Trend[]): string[] {
    return trends
      .filter(t => t.tweet_count && t.tweet_count > 10000)
      .slice(0, 10)
      .map(t => t.trend_name.replace('#', '').replace(/_/g, ' '))
      .filter(kw => this.isValidKeyword(kw));
  }

  private isValidKeyword(kw: string): boolean {
    if (kw.length < 3 || kw.length > 30) return false;
    if (!/^[a-zA-Z0-9\s\-]+$/.test(kw)) return false;
    
    const stopWords = ['the', 'is', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
    if (stopWords.includes(kw.toLowerCase())) return false;
    
    return true;
  }
}

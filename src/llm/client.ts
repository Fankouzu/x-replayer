import OpenAI from 'openai';
import type { LLMConfig, GenerateReplyOptions, LLMResponse, ReplyStrategy } from './types';
import type { Tweet } from '../twitter/types';

export class LLMClient {
  private client: OpenAI;
  private model: string;
  
  constructor(config: LLMConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://api.openai.com/v1',
      timeout: config.timeout || 30000,
    });
    this.model = config.model || 'gpt-4o-mini';
  }

  get baseURL(): string {
    return this.client.baseURL;
  }

  async selectStrategy(tweet: Tweet): Promise<ReplyStrategy> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: 'system',
          content: 'You are a social media expert. Select the best reply strategy for the given tweet. Strategies: AGREE_SHORT, SUPPLEMENT, QUESTION, DEBATE, DISCUSS_DEEP. Return ONLY the strategy name.'
        },
        {
          role: 'user',
          content: `Tweet: ${tweet.text}`
        }
      ],
      temperature: 0,
    });

    const strategy = response.choices[0]?.message.content?.trim() as ReplyStrategy;
    const validStrategies: ReplyStrategy[] = ['AGREE_SHORT', 'SUPPLEMENT', 'QUESTION', 'DEBATE', 'DISCUSS_DEEP'];
    
    if (validStrategies.includes(strategy)) {
      return strategy;
    }
    
    return 'AGREE_SHORT';
  }

  async generateReply(options: GenerateReplyOptions): Promise<LLMResponse> {
    const { tweet, strategy, maxRetries = 3 } = options;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.client.chat.completions.create({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: `You are a helpful assistant. Generate a reply to the tweet using the strategy: ${strategy}.`
            },
            {
              role: 'user',
              content: `Tweet: ${tweet.text}`
            }
          ],
        });

        return {
          content: response.choices[0]?.message.content || '',
          strategy,
          tokensUsed: response.usage?.total_tokens,
        };
      } catch (error) {
        lastError = error;
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }
}

import { z } from 'zod';

export const configSchema = z.object({
  // Twitter credentials - 名称对应 Twitter 开发者后台
  twitter: z.object({
    // Bearer Token - 用于搜索/读取操作
    bearerToken: z.string().min(1, 'TWITTER_BEARER_TOKEN is required'),
    // OAuth 1.0a - 用于发推
    consumerKey: z.string().optional(),
    consumerSecret: z.string().optional(),
    accessToken: z.string().optional(),
    accessTokenSecret: z.string().optional(),
    // OAuth 2.0 - 可选
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
  }),
  
  // LLM configuration
  llm: z.object({
    apiKey: z.string().min(1, 'LLM_API_KEY is required'),
    baseURL: z.string().url().optional(),
    model: z.string().default('gpt-4o-mini'),
    timeout: z.number().positive().default(30000),
  }),
  
  // Database configuration
  database: z.object({
    path: z.string().default('./data/twitter-bot.db'),
  }),
  
  // Bot behavior
  bot: z.object({
    maxRepliesPerRun: z.number().int().positive().default(10),
    maxRepliesPerDay: z.number().int().positive().default(50),
    dedupWindowDays: z.number().int().positive().default(7),
    dryRun: z.boolean().default(false),
  }),
  
  // Search configuration
  search: z.object({
    keywords: z.array(z.string()).default(['AI', 'Web3', 'crypto', 'blockchain']),
    hashtags: z.array(z.string()).default(['#AI', '#Web3', '#crypto']),
    minLikes: z.number().int().nonnegative().default(10),
    minRetweets: z.number().int().nonnegative().default(5),
    minFollowers: z.number().int().nonnegative().default(1000),
  }),
});

export type Config = z.infer<typeof configSchema>;

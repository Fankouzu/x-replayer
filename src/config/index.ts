import { configSchema, type Config } from './schema';
import { readFileSync, existsSync } from 'fs';

/**
 * Simple deep merge for configuration objects
 */
function deepMerge(target: any, source: any): any {
  const output = { ...target };
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else if (source[key] !== undefined) {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  return output;
}

function isObject(item: any): boolean {
  return (item && typeof item === 'object' && !Array.isArray(item));
}

export function loadConfig(): Config {
  // 1. Load from environment variables
  // 环境变量名称对应 Twitter 开发者后台的密钥名称
  const envConfig = {
    twitter: {
      // Bearer Token - 搜索/读取操作必需
      bearerToken: process.env.TWITTER_BEARER_TOKEN,
      // OAuth 1.0a - 发推操作需要
      consumerKey: process.env.CONSUMER_KEY,
      consumerSecret: process.env.CONSUMER_SECRET,
      accessToken: process.env.ACCESS_TOKEN,
      accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
      // OAuth 2.0 - 可选
      clientId: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
    },
    llm: {
      apiKey: process.env.LLM_API_KEY,
      baseURL: process.env.LLM_BASE_URL,
      model: process.env.LLM_MODEL,
      timeout: process.env.LLM_TIMEOUT ? parseInt(process.env.LLM_TIMEOUT) : undefined,
    },
    database: {
      path: process.env.DATABASE_PATH,
    },
    bot: {
      maxRepliesPerRun: process.env.MAX_REPLIES_PER_RUN ? parseInt(process.env.MAX_REPLIES_PER_RUN) : undefined,
      maxRepliesPerDay: process.env.MAX_REPLIES_PER_DAY ? parseInt(process.env.MAX_REPLIES_PER_DAY) : undefined,
      dedupWindowDays: process.env.DEDUP_WINDOW_DAYS ? parseInt(process.env.DEDUP_WINDOW_DAYS) : undefined,
      dryRun: process.env.DRY_RUN === 'true' ? true : (process.env.DRY_RUN === 'false' ? false : undefined),
    },
    search: {
      keywords: process.env.SEARCH_KEYWORDS ? process.env.SEARCH_KEYWORDS.split(',') : undefined,
      hashtags: process.env.SEARCH_HASHTAGS ? process.env.SEARCH_HASHTAGS.split(',') : undefined,
      minLikes: process.env.SEARCH_MIN_LIKES ? parseInt(process.env.SEARCH_MIN_LIKES) : undefined,
      minRetweets: process.env.SEARCH_MIN_RETWEETS ? parseInt(process.env.SEARCH_MIN_RETWEETS) : undefined,
      minFollowers: process.env.SEARCH_MIN_FOLLOWERS ? parseInt(process.env.SEARCH_MIN_FOLLOWERS) : undefined,
    }
  };
  
  // 2. Load from JSON file if exists (config.json)
  let jsonConfig = {};
  if (existsSync('config.json')) {
    try {
      jsonConfig = JSON.parse(readFileSync('config.json', 'utf-8'));
    } catch (error) {
      console.error('Error parsing config.json:', error);
    }
  }
  
  // 3. Merge and validate
  // Environment variables should have priority over JSON file
  const merged = deepMerge(jsonConfig, envConfig);
  
  const result = configSchema.safeParse(merged);
  
  if (!result.success) {
    console.error('❌ Configuration validation failed:');
    result.error.issues.forEach((err: any) => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
    process.exit(1);
  }
  
  return result.data;
}

export const config = loadConfig();

import { Database } from 'bun:sqlite';
import { TwitterClient } from '../twitter/client';
import { LLMClient } from '../llm/client';
import { Orchestrator } from '../orchestrator/orchestrator';
import { loadConfig } from '../config';
import { logger } from '../utils/logger';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const once = args.includes('--once');
const maxRepliesIdx = args.indexOf('--max-replies');
const maxReplies = maxRepliesIdx >= 0 ? parseInt(args[maxRepliesIdx + 1]) : undefined;

async function main() {
  const config = loadConfig();
  const envDryRun = process.env.DRY_RUN;
  if (dryRun) config.bot.dryRun = true;

  logger.info('Execution mode', {
    dryRun: config.bot.dryRun,
    source: dryRun ? 'cli_flag' : envDryRun !== undefined ? 'env_or_config' : 'default',
    envDryRun,
  });

  const db = new Database(config.database.path);

  // 使用新的配置结构
  const twitter = new TwitterClient({
    bearerToken: config.twitter.bearerToken,
    consumerKey: config.twitter.consumerKey,
    consumerSecret: config.twitter.consumerSecret,
    accessToken: config.twitter.accessToken,
    accessTokenSecret: config.twitter.accessTokenSecret,
    clientId: config.twitter.clientId,
    clientSecret: config.twitter.clientSecret,
  });

  const llm = new LLMClient(config.llm);
  const orchestrator = new Orchestrator(twitter, llm, db, config);

  const result = await orchestrator.run(maxReplies);
  console.log(JSON.stringify(result, null, 2));

  db.close();
  process.exit(0);
}

main().catch((e) => {
  logger.error('Fatal', { error: e.message });
  process.exit(1);
});

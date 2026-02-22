import { config } from './index';

console.log('✅ Configuration is valid!');
if (process.env.DEBUG_CONFIG === 'true') {
  console.log('Current Configuration:', JSON.stringify(config, null, 2));
}

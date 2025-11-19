import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get directory name in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables FIRST - specify path explicitly
dotenv.config({ path: join(__dirname, '..', '.env') });

import app from './server';
import { config } from './config/env';
import { logger } from './config/logger';

// Start server
app.listen(config.PORT, () => {
  logger.info(`Server is running on port ${config.PORT}`);
  logger.info(`Health check available at http://localhost:${config.PORT}/health`);
});

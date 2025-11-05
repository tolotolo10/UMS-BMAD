import dotenv from 'dotenv';

// Load environment variables FIRST
dotenv.config();

import app from './server';
import { config } from './config/env';
import { logger } from './config/logger';

// Start server
app.listen(config.PORT, () => {
  logger.info(`Server is running on port ${config.PORT}`);
  logger.info(`Health check available at http://localhost:${config.PORT}/health`);
});

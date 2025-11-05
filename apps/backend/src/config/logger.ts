/**
 * Centralized Logger Configuration
 * Single Pino logger instance for the entire application
 */

import pino from 'pino';
import { config } from './env';

export const logger = pino({
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
});

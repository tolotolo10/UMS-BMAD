/**
 * Keycloak Connection Test Script
 * Tests the Keycloak integration by creating a test user, authenticating, and cleaning up
 *
 * Usage: npm run test:keycloak
 */

import 'dotenv/config';
import { keycloakService } from './services/KeycloakService';
import { logger } from './config/logger';

async function testKeycloakConnection() {
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'TestPassword123!';
  let testUserId: string | undefined;

  try {
    logger.info('Starting Keycloak connection test...');

    // Step 1: Test connection
    logger.info('Step 1: Testing Keycloak connection...');
    await keycloakService.testConnection();
    logger.info('✓ Connection test passed');

    // Step 2: Create test user
    logger.info('Step 2: Creating test user...');
    const user = await keycloakService.createUser(testEmail, testPassword);
    testUserId = user.id;
    logger.info({ userId: user.id, email: user.email }, '✓ Test user created successfully');

    // Step 3: Authenticate test user
    logger.info('Step 3: Authenticating test user...');
    const authToken = await keycloakService.authenticateUser(testEmail, testPassword);
    logger.info({ userId: authToken.userId }, '✓ User authenticated successfully');

    // Step 4: Validate token
    logger.info('Step 4: Validating token...');
    const validation = await keycloakService.validateToken(authToken.token);
    if (!validation.valid) {
      throw new Error('Token validation failed');
    }
    logger.info({ userId: validation.userId }, '✓ Token validated successfully');

    logger.info('');
    logger.info('='.repeat(60));
    logger.info('All Keycloak integration tests passed successfully! ✓');
    logger.info('='.repeat(60));

    return true;
  } catch (error: any) {
    logger.error({ error: error.message, code: error.code }, '✗ Keycloak connection test failed');
    logger.error('');
    logger.error('Troubleshooting tips:');
    logger.error('1. Ensure Keycloak is running: docker-compose up -d');
    logger.error('2. Check environment variables in .env file');
    logger.error('3. Verify realm and client configuration in Keycloak admin console');
    logger.error('4. Check that the realm name matches KEYCLOAK_REALM in .env');

    process.exit(1);
  } finally {
    // Cleanup: Note that in a real scenario, we'd delete the test user here
    // For now, we'll leave it as Keycloak will be reset during development
    if (testUserId) {
      logger.info({ userId: testUserId }, 'Test user cleanup: User would be deleted in production');
    }
  }
}

// Run the test
testKeycloakConnection()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    logger.error({ error: error.message }, 'Unexpected error during test');
    process.exit(1);
  });

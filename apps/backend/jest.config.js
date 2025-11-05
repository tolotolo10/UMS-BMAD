module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
  ],
  coverageDirectory: 'coverage',
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  moduleNameMapper: {
    '^@ums-login/shared$': '<rootDir>/../../packages/shared/src/index.ts',
    '^@keycloak/keycloak-admin-client$': '<rootDir>/tests/__mocks__/keycloak-admin-client.ts',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@keycloak|uuid)/)',
  ],
  extensionsToTreatAsEsm: ['.ts'],
};

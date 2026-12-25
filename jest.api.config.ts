import type { Config } from 'jest';

const config: Config = {
  testMatch: ['<rootDir>/tests/api/**/*.spec.ts'],
  testEnvironment: 'node',
  testTimeout: 30_000,
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }]
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  verbose: true
};

export default config;


const { takeCoverage } = require('node:v8');

// NODE_V8_COVERAGE does not flush automatically when the server receives SIGTERM.
process.once('SIGTERM', () => {
  takeCoverage();
  process.exit(0);
});

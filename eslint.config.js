const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*', 'verify/*', 'node_modules/*'],
  },
  {
    // The React Compiler ruleset false-positives on two patterns this app uses as core
    // primitives: reanimated shared-value mutation (`sv.value = withSpring(...)`) trips
    // `immutability`, and reading matter-js bodies via refs inside gesture callbacks (off
    // the render path) trips `refs`. Disable just those two; rules-of-hooks +
    // exhaustive-deps stay on.
    rules: {
      'react-hooks/immutability': 'off',
      'react-hooks/refs': 'off',
    },
  },
]);

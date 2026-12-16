const {fixupConfigRules} = require('@eslint/compat');
const globals = require('globals');
const reactNativeConfig = require('@react-native/eslint-config/flat');

module.exports = [
  {ignores: ['coverage/', 'android/', 'ios/', 'build/', 'dist/', '.expo/']},
  // eslint-plugin-ft-flow 2.x (usado por @react-native/eslint-config) ainda usa a API de regras do ESLint 8.
  ...fixupConfigRules(reactNativeConfig),
  {files: ['scripts/**/*.js'], languageOptions: {globals: globals.node}},
];

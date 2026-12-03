// Expo's Metro config, plus: ignore the project's build output and test results. Metro's file watcher crashes on
// Windows (lstat of a garbled "\?\C:\..." path) when `npm run build:web` or the e2e tests rewrite them under a running
// dev server. Only these folders at the project root (packages have `dist` folders of their own).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const own = ['dist', 'test-results', 'playwright-report'];
config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  // the watcher matches project-relative paths, the resolver absolute ones
  new RegExp(`^(?:${own.join('|')})$`),
  new RegExp(`^${escape(__dirname + path.sep)}(?:${own.join('|')})(?:[\\\\/]|$)`),
];
module.exports = config;

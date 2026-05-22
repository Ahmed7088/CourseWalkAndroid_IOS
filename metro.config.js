const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

const config = {
  resolver: {
    ...defaultConfig.resolver,
    assetExts: Array.from(
      new Set([...assetExts, 'db', 'mp3', 'ttf', 'obj', 'mp4']),
    ),
    sourceExts,
  },
  watcher: {
    watchman: false,
  },
};

module.exports = mergeConfig(defaultConfig, config);

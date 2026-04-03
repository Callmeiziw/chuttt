const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

// Only watch the client directory — prevent Metro from watching the
// workspace root (parent) which has no node_modules folder.
config.watchFolders = [projectRoot];

// Explicitly set the project root so Metro doesn't crawl upwards
config.projectRoot = projectRoot;

// Redirect react-native-webrtc to a stub when the native module isn't installed.
// To enable real WebRTC: npx expo install react-native-webrtc expo-dev-client
const webrtcPath = path.resolve(projectRoot, 'src/mocks/webrtc-stub.js');
try {
  require.resolve('react-native-webrtc');
} catch {
  config.resolver = config.resolver ?? {};
  config.resolver.extraNodeModules = {
    ...(config.resolver.extraNodeModules ?? {}),
    'react-native-webrtc': webrtcPath,
  };
}

module.exports = config;

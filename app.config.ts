// Expo reads app.json first, then this file. It adds the Google Maps key from .env,
// so the key is used in a real Android build but is never committed to GitHub.
// (Expo Go has its own Google Maps key, so it does not need this.)
import { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = (config.plugins ?? []).filter((p) => (Array.isArray(p) ? p[0] : p) !== 'react-native-maps');
  plugins.push(['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }]);
  return { ...config, plugins } as ExpoConfig;
};

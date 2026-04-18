import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.mybasic.googl',
  appName: '4Samajh Registration',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    // This allows the app to communicate with Firebase easily on mobile
    androidScheme: 'https'
  }
};

export default config;

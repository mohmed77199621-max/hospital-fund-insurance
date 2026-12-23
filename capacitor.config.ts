import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'eg.gov.sohag.fund',
  appName: 'توزيعة الصندوق',
  webDir: 'dist',
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 800, backgroundColor: '#123f3a', showSpinner: false },
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
    StatusBar: { style: 'DARK', backgroundColor: '#0d2a28', overlaysWebView: false },
  },
};

export default config;

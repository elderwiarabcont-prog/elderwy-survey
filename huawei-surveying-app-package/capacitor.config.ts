import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.eldarwi.surveying',
  appName: 'Elderwy Survey',
  webDir: 'www',
  backgroundColor: '#0b5d2e',
  android: {
    allowMixedContent: true
  },
  server: {
    androidScheme: 'https'
  },
  plugins: {
    Geolocation: {
      // يطلب إذن الموقع وقت التشغيل عند أول استخدام لأداة GPS
    }
  }
};

export default config;

/**
 * Salin file ini menjadi `config.js` dan isi sesuai kredensial Firebase & Cloudflare Worker Anda.
 * File `config.js` diabaikan oleh Git (.gitignore) agar konfigurasi environment tetap terpisah.
 */
export const APP_CONFIG = {
  ENV: 'DEV',
  API_GATEWAY_URL: 'https://ssp-api-gateway-dev.SUBDOMAIN_ANDA.workers.dev',
  FIREBASE: {
    apiKey: 'AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    authDomain: 'PROJECT_ID.firebaseapp.com',
    projectId: 'PROJECT_ID',
    appId: '1:XXXXXXXXXXXX:web:XXXXXXXXXXXXXX'
  }
};

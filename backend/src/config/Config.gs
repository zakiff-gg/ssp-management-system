/**
 * SSP Management System - Konfigurasi Utama Backend (Google Apps Script)
 * Simpan semua rahasia di Script Properties (File > Project Settings > Script Properties)
 */

const CONFIG = {
  ENV: PropertiesService.getScriptProperties().getProperty('ENV') || 'DEV',
  HMAC_SECRET: PropertiesService.getScriptProperties().getProperty('HMAC_SECRET') || '',
  ALLOWED_CLOCK_SKEW_SECONDS: 300, // 5 menit replay protection
  DB_KEYS: [
    'SSP_SYS_DB',
    'SSP_PROJECT_DB',
    'SSP_FINANCE_DB',
    'SSP_HR_DB',
    'SSP_ATTENDANCE_DB',
    'SSP_INVOICE_DB',
    'SSP_PURCHASING_DB',
    'SSP_DOCUMENT_DB'
  ],
  DRIVE_ROOT_FOLDER_ID: PropertiesService.getScriptProperties().getProperty('DRIVE_ROOT_FOLDER_ID') || ''
};

function getDbId(dbName) {
  const id = PropertiesService.getScriptProperties().getProperty(dbName);
  if (!id) {
    throw new Error('Database ID belum dikonfigurasi di Script Properties: ' + dbName);
  }
  return id;
}

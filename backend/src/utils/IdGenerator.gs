/**
 * Generator ID Unik Internal & Nomor Bisnis Terpisah
 */

const ID_PREFIX_MAP = {
  USER: 'USR',
  ROLE: 'ROL',
  PROJECT: 'PRJ',
  CLIENT: 'CLI',
  EMPLOYEE: 'EMP',
  INVOICE: 'INV',
  VENDOR: 'VND',
  TRANSACTION: 'TRX',
  DOCUMENT: 'DOC',
  JOURNAL: 'JRN',
  AUDIT: 'AUD',
  BACKUP: 'BKP'
};

function generateUniqueId(entityType) {
  const prefix = ID_PREFIX_MAP[entityType] || 'REC';
  const now = new Date();
  const datePart = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyyMMdd');
  const randomPart = Utilities.getUuid().replace(/-/g, '').substring(0, 8).toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
}

function getIsoNow() {
  return new Date().toISOString();
}

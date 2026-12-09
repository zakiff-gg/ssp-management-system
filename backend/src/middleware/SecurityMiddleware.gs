/**
 * Verifikasi HMAC-SHA256 & Replay Protection dari Cloudflare Worker
 */

function verifyRequestSecurity(e, rawBody) {
  if (!CONFIG.HMAC_SECRET) {
    throw new Error('HMAC_SECRET belum diatur di Script Properties.');
  }

  let parsedBody = {};
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : {};
  } catch (err) {
    throw new Error('Format JSON request tidak valid.');
  }

  const security = parsedBody._security || {};
  const timestamp = Number(security.timestamp || 0);
  const nonce = String(security.nonce || '');
  const signature = String(security.signature || '');
  const payloadStr = JSON.stringify(parsedBody.payload || {});

  if (!timestamp || !nonce || !signature) {
    throw new Error('Header/metadata keamanan HMAC tidak lengkap.');
  }

  // 1. Cek Replay Protection (Timestamp Skew)
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestamp) > CONFIG.ALLOWED_CLOCK_SKEW_SECONDS) {
    throw new Error('Request kadaluarsa (Replay protection triggered).');
  }

  // 2. Cek Nonce Duplikat menggunakan CacheService
  const cache = CacheService.getScriptCache();
  const nonceKey = 'NONCE_' + nonce;
  if (cache.get(nonceKey)) {
    throw new Error('Nonce sudah pernah digunakan (Duplicate request blocked).');
  }
  cache.put(nonceKey, '1', CONFIG.ALLOWED_CLOCK_SKEW_SECONDS);

  // 3. Validasi Signature HMAC-SHA256: timestamp + "." + nonce + "." + payloadStr
  const messageToSign = `${timestamp}.${nonce}.${payloadStr}`;
  const rawSig = Utilities.computeHmacSha256Signature(messageToSign, CONFIG.HMAC_SECRET);
  const expectedSig = rawSig.map(function(b) {
    const v = (b < 0) ? b + 256 : b;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');

  if (expectedSig !== signature.toLowerCase()) {
    throw new Error('Signature HMAC tidak valid. Akses ditolak.');
  }

  return {
    auth: parsedBody.auth || {},
    action: parsedBody.action || '',
    payload: parsedBody.payload || {},
    requestId: security.requestId || generateUniqueId('AUDIT')
  };
}

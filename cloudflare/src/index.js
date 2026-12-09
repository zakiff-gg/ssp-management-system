/**
 * SSP Management System — Cloudflare Worker API Gateway
 * Tugas:
 * 1. CORS & Preflight Handling
 * 2. Rate Limiting dasar per IP
 * 3. Verifikasi Firebase ID Token (JWT RS256 via Google Public Keys)
 * 4. Menandatangani request ke Google Apps Script menggunakan HMAC-SHA256
 */

const rateLimitMap = new Map();

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const corsHeaders = buildCorsHeaders(origin, env.ALLOWED_ORIGINS);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return jsonOut(405, { success: false, message: 'Method tidak diizinkan. Gunakan POST.' }, corsHeaders);
    }

    // 1. Rate Limiting sederhana (maks 60 request / menit / IP)
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(clientIp, 60)) {
      return jsonOut(429, { success: false, message: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, corsHeaders);
    }

    try {
      // 2. Ekstrak & Verifikasi Firebase Bearer Token
      const authHeader = request.headers.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return jsonOut(401, { success: false, message: 'Token autentikasi tidak ditemukan.' }, corsHeaders);
      }
      const idToken = authHeader.slice(7).trim();
      const decodedUser = await verifyFirebaseToken(idToken, env.FIREBASE_PROJECT_ID);

      // 3. Validasi Body Request
      const body = await request.json();
      if (!body || !body.action) {
        return jsonOut(400, { success: false, message: 'Parameter action wajib diisi.' }, corsHeaders);
      }

      const payload = body.payload || {};
      const payloadStr = JSON.stringify(payload);

      // 4. Buat Signature HMAC-SHA256
      const timestamp = Math.floor(Date.now() / 1000);
      const nonce = crypto.randomUUID();
      const requestId = 'REQ-' + crypto.randomUUID().slice(0, 8).toUpperCase();
      const messageToSign = `${timestamp}.${nonce}.${payloadStr}`;
      const signature = await signHmacSha256(messageToSign, env.HMAC_SECRET);

      const gasEnvelope = {
        _security: {
          timestamp,
          nonce,
          signature,
          requestId
        },
        auth: {
          uid: decodedUser.sub,
          email: decodedUser.email,
          displayName: decodedUser.name || ''
        },
        action: body.action,
        payload: payload
      };

      // 5. Teruskan ke Google Apps Script Web App
      const gasRes = await fetch(env.GAS_WEBAPP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gasEnvelope),
        redirect: 'follow'
      });

      const gasText = await gasRes.text();
      return new Response(gasText, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });

    } catch (err) {
      return jsonOut(401, { success: false, message: err.message || 'Unauthorized' }, corsHeaders);
    }
  }
};

function buildCorsHeaders(origin, allowedOriginsStr) {
  const allowed = (allowedOriginsStr || '').split(',').map(s => s.trim());
  const allowOrigin = allowed.includes(origin) ? origin : (allowed[0] || '*');
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonOut(status, data, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}

function isRateLimited(ip, maxPerMin) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > entry.resetAt) {
    entry.count = 1;
    entry.resetAt = now + 60000;
  } else {
    entry.count += 1;
  }
  rateLimitMap.set(ip, entry);
  return entry.count > maxPerMin;
}

async function signHmacSha256(message, secret) {
  if (!secret) throw new Error('HMAC_SECRET belum dikonfigurasi pada Worker.');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyFirebaseToken(token, projectId) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Format JWT tidak valid.');

  const header = JSON.parse(atobUrl(parts[0]));
  const payload = JSON.parse(atobUrl(parts[1]));

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) throw new Error('Sesi login telah berakhir. Silakan login ulang.');
  if (payload.aud !== projectId) throw new Error('Token tidak cocok dengan Firebase Project ID.');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Issuer token tidak valid.');
  if (!payload.sub || !payload.email) throw new Error('Token tidak memuat email pengguna.');

  // Ambil Public Keys Google JWK
  const jwksRes = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const { keys } = await jwksRes.json();
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) throw new Error('Public key verifikasi token tidak ditemukan.');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const enc = new TextEncoder();
  const data = enc.encode(`${parts[0]}.${parts[1]}`);
  const sig = base64UrlToUint8Array(parts[2]);

  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, sig, data);
  if (!valid) throw new Error('Tanda tangan token Firebase tidak sah.');

  return payload;
}

function atobUrl(str) {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
  return atob(padded);
}

function base64UrlToUint8Array(str) {
  const bin = atobUrl(str);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

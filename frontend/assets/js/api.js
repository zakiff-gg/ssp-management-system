import { APP_CONFIG } from './config.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

export async function apiCall(action, payload = {}) {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Anda belum login.');
  }

  const token = await user.getIdToken();
  const response = await fetch(APP_CONFIG.API_GATEWAY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ action, payload })
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Permintaan gagal diproses server.');
  }
  return result.data;
}

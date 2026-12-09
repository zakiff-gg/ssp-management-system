import { APP_CONFIG } from './config.js';
import { apiCall } from './api.js';
import { showToast, closeModal } from './ui.js';
import { renderDashboard } from '../../pages/dashboard/dashboard.js';
import { renderProjects } from '../../pages/projects/projects.js';

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

const app = initializeApp(APP_CONFIG.FIREBASE);
const auth = getAuth(app);

let currentSession = null;

const MENU_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', perm: 'DASHBOARD.VIEW', ready: true },
  { key: 'projects', label: 'Proyek', perm: 'PROJECTS.VIEW', ready: true },
  { key: 'finance', label: 'Keuangan', perm: 'FINANCE.VIEW', ready: false },
  { key: 'hr', label: 'HR & Karyawan', perm: 'HR.VIEW', ready: false },
  { key: 'attendance', label: 'Absensi', perm: 'ATTENDANCE.VIEW', ready: false },
  { key: 'invoices', label: 'Invoice', perm: 'INVOICES.VIEW', ready: false },
  { key: 'purchasing', label: 'Purchasing', perm: 'PURCHASING.VIEW', ready: false },
  { key: 'documents', label: 'Dokumen', perm: 'DOCUMENTS.VIEW', ready: false },
  { key: 'audit', label: 'Audit Log', perm: 'SETTINGS.VIEW', ready: true }
];

document.getElementById('env-badge').textContent = APP_CONFIG.ENV;
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('toggle-sidebar').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  btn.disabled = true;
  btn.textContent = 'Memverifikasi...';
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    showToast('Login gagal: ' + err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Masuk ke Sistem';
  }
});

document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, async (firebaseUser) => {
  const loginView = document.getElementById('login-view');
  const appView = document.getElementById('app-view');

  if (!firebaseUser) {
    currentSession = null;
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
    return;
  }

  try {
    currentSession = await apiCall('AUTH.ME');
    document.getElementById('user-name').textContent = currentSession.user.FULL_NAME;
    document.getElementById('user-role').textContent = currentSession.role.ROLE_NAME;

    buildSidebar();
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    navigateTo('dashboard');
  } catch (err) {
    showToast(err.message, 'error');
    await signOut(auth);
  }
});

function hasPerm(permCode) {
  if (!currentSession) return false;
  if (currentSession.role.ROLE_CODE === 'SUPER_ADMIN') return true;
  return currentSession.permissions.includes(permCode);
}

function buildSidebar() {
  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = MENU_ITEMS
    .filter(item => hasPerm(item.perm))
    .map(item => `
      <button data-nav="${item.key}"
        class="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left hover:bg-slate-800 text-slate-300 transition">
        <span class="sidebar-label">${item.label}</span>
        ${!item.ready ? '<span class="sidebar-label text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">Next</span>' : ''}
      </button>
    `).join('');

  nav.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
  });
}

async function navigateTo(routeKey) {
  const main = document.getElementById('main-content');
  const titleEl = document.getElementById('page-title');
  const breadEl = document.getElementById('page-breadcrumb');

  if (routeKey === 'dashboard') {
    titleEl.textContent = 'Dashboard';
    breadEl.textContent = 'Home / Dashboard';
    await renderDashboard(main, currentSession);
  } else if (routeKey === 'projects') {
    titleEl.textContent = 'Master Proyek';
    breadEl.textContent = 'Home / Manajemen Proyek';
    await renderProjects(main, currentSession);
  } else if (routeKey === 'audit') {
    titleEl.textContent = 'Audit Trail Sistem';
    breadEl.textContent = 'Home / Sistem / Audit Log';
    main.innerHTML = '<div class="text-sm text-slate-500">Memuat log audit...</div>';
    const logs = await apiCall('SYSTEM.AUDIT_LOGS', { page: 1, limit: 30 });
    main.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
            <tr>
              <th class="p-3">Waktu</th>
              <th class="p-3">Pengguna</th>
              <th class="p-3">Modul</th>
              <th class="p-3">Aksi</th>
              <th class="p-3">Record ID</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${(logs.items || []).map(l => `
              <tr>
                <td class="p-3 font-mono">${l.CREATED_AT}</td>
                <td class="p-3">${l.USER_EMAIL}</td>
                <td class="p-3 font-semibold">${l.MODULE}</td>
                <td class="p-3">${l.ACTION}</td>
                <td class="p-3 font-mono">${l.RECORD_ID}</td>
              </tr>
            `).join('') || '<tr><td colspan="5" class="p-6 text-center text-slate-400">Belum ada catatan audit.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  } else {
    titleEl.textContent = routeKey.toUpperCase();
    breadEl.textContent = `Home / ${routeKey}`;
    main.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <h3 class="font-bold text-slate-800 text-base">Modul Dalam Antrean Tahap Berikutnya</h3>
        <p class="text-sm text-slate-500 mt-1">Sesuai Master Specification, modul ini akan dibangun setelah Phase 1 (Core System & Master Proyek) selesai diuji.</p>
      </div>
    `;
  }
}

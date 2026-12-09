import { apiCall } from '../../assets/js/api.js';
import { formatRupiah, showToast } from '../../assets/js/ui.js';

export async function renderDashboard(container, session) {
  container.innerHTML = `<div class="text-sm text-slate-500">Memuat ringkasan sistem...</div>`;

  try {
    const res = await apiCall('PROJECTS.LIST', { page: 1, limit: 100 });
    const projects = res.items || [];
    const activeCount = projects.filter(p => p.STATUS === 'Active').length;
    const totalContract = projects.reduce((sum, p) => sum + Number(p.CONTRACT_VALUE || 0), 0);

    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div class="bg-white p-5 rounded-xl border border-slate-200">
          <div class="text-xs font-medium text-slate-500 uppercase">Total Proyek</div>
          <div class="text-2xl font-bold text-slate-900 mt-1">${projects.length}</div>
          <div class="text-xs text-emerald-600 mt-1">${activeCount} Proyek Aktif</div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200">
          <div class="text-xs font-medium text-slate-500 uppercase">Total Nilai Kontrak</div>
          <div class="text-2xl font-bold text-slate-900 mt-1">${formatRupiah(totalContract)}</div>
          <div class="text-xs text-slate-400 mt-1">Akumulasi seluruh proyek</div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200">
          <div class="text-xs font-medium text-slate-500 uppercase">Status Core System</div>
          <div class="text-lg font-bold text-emerald-600 mt-1">Terhubung & Aman</div>
          <div class="text-xs text-slate-500 mt-1">Role: ${session.role.ROLE_NAME}</div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 p-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-bold text-slate-900">Kontrol Sistem & Backup</h3>
            <p class="text-xs text-slate-500">Jalankan snapshot seluruh 8 database spreadsheet ke Google Drive.</p>
          </div>
          ${session.role.ROLE_CODE === 'SUPER_ADMIN' ? `
            <button id="btn-run-backup" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg">
              Jalankan Backup Sekarang
            </button>
          ` : ''}
        </div>
      </div>
    `;

    const backupBtn = document.getElementById('btn-run-backup');
    if (backupBtn) {
      backupBtn.addEventListener('click', async () => {
        backupBtn.disabled = true;
        backupBtn.textContent = 'Memproses Backup...';
        try {
          const bRes = await apiCall('SYSTEM.BACKUP');
          showToast('Backup selesai! Folder ID: ' + bRes.folderId, 'success');
        } catch (e) {
          showToast(e.message, 'error');
        } finally {
          backupBtn.disabled = false;
          backupBtn.textContent = 'Jalankan Backup Sekarang';
        }
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="p-4 bg-red-50 text-red-700 rounded-lg text-sm">${err.message}</div>`;
  }
}

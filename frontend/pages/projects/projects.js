import { apiCall } from '../../assets/js/api.js';
import { formatRupiah, openModal, closeModal, showToast } from '../../assets/js/ui.js';

export async function renderProjects(container, session) {
  const canCreate = !session.role.IS_READ_ONLY;

  container.innerHTML = `
    <div class="bg-white rounded-xl border border-slate-200">
      <div class="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <input type="text" id="proj-search" placeholder="Cari nomor, nama proyek, atau klien..."
            class="px-3.5 py-2 border border-slate-300 rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-600" />
          <select id="proj-status" class="px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="">Semua Status</option>
            <option value="Planning">Planning</option>
            <option value="Active">Active</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
        ${canCreate ? `
          <button id="btn-new-project" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg">
            + Tambah Proyek
          </button>
        ` : ''}
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <th class="py-3 px-4">No. Proyek</th>
              <th class="py-3 px-4">Nama Proyek</th>
              <th class="py-3 px-4">Klien</th>
              <th class="py-3 px-4">Nilai Kontrak</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody id="projects-tbody" class="divide-y divide-slate-100">
            <tr><td colspan="6" class="py-8 text-center text-slate-400">Memuat data proyek...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  async function loadTable() {
    const search = document.getElementById('proj-search').value;
    const status = document.getElementById('proj-status').value;
    const tbody = document.getElementById('projects-tbody');

    try {
      const data = await apiCall('PROJECTS.LIST', { search, status });
      const rows = data.items || [];

      if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Belum ada data proyek.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows.map(p => `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4 font-mono text-xs font-semibold text-slate-700">${p.PROJECT_NO}</td>
          <td class="py-3 px-4 font-medium text-slate-900">${p.PROJECT_NAME}</td>
          <td class="py-3 px-4 text-slate-600">${p.CLIENT_NAME}</td>
          <td class="py-3 px-4 font-medium">${formatRupiah(p.CONTRACT_VALUE)}</td>
          <td class="py-3 px-4">
            <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">${p.STATUS}</span>
          </td>
          <td class="py-3 px-4 text-right space-x-2">
            ${canCreate ? `
              <button data-edit="${p.ID}" class="text-xs font-semibold text-blue-600 hover:underline">Edit</button>
              <button data-archive="${p.ID}" class="text-xs font-semibold text-red-600 hover:underline">Arsipkan</button>
            ` : '<span class="text-xs text-slate-400">Read-Only</span>'}
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = rows.find(r => r.ID === btn.dataset.edit);
          openProjectForm(item, loadTable);
        });
      });

      tbody.querySelectorAll('[data-archive]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('Arsipkan proyek ini? Data tetap tersimpan di histori audit.')) return;
          try {
            await apiCall('PROJECTS.ARCHIVE', { ID: btn.dataset.archive });
            showToast('Proyek berhasil diarsipkan.', 'success');
            loadTable();
          } catch (e) {
            showToast(e.message, 'error');
          }
        });
      });

    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-red-600">${err.message}</td></tr>`;
    }
  }

  document.getElementById('proj-search').addEventListener('input', loadTable);
  document.getElementById('proj-status').addEventListener('change', loadTable);

  const btnNew = document.getElementById('btn-new-project');
  if (btnNew) {
    btnNew.addEventListener('click', () => openProjectForm(null, loadTable));
  }

  loadTable();
}

function openProjectForm(existing, onSuccess) {
  const isEdit = Boolean(existing);
  openModal(isEdit ? 'Edit Master Proyek' : 'Tambah Proyek Baru', `
    <form id="project-form" class="space-y-4 text-sm">
      <div>
        <label class="block font-medium text-slate-700 mb-1">Nama Proyek *</label>
        <input type="text" name="PROJECT_NAME" required value="${existing?.PROJECT_NAME || ''}"
          class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
      </div>
      <div>
        <label class="block font-medium text-slate-700 mb-1">Nama Klien *</label>
        <input type="text" name="CLIENT_NAME" required value="${existing?.CLIENT_NAME || ''}"
          class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-700 mb-1">Nilai Kontrak (Rp)</label>
          <input type="number" name="CONTRACT_VALUE" value="${existing?.CONTRACT_VALUE || 0}"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label class="block font-medium text-slate-700 mb-1">Status</label>
          <select name="STATUS" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
            ${['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'].map(st =>
              `<option value="${st}" ${existing?.STATUS === st ? 'selected' : ''}>${st}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block font-medium text-slate-700 mb-1">Tanggal Mulai</label>
          <input type="date" name="START_DATE" value="${existing?.START_DATE || ''}"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label class="block font-medium text-slate-700 mb-1">Tanggal Selesai</label>
          <input type="date" name="END_DATE" value="${existing?.END_DATE || ''}"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
      </div>
      <div>
        <label class="block font-medium text-slate-700 mb-1">Lokasi & Penanggung Jawab (PIC)</label>
        <div class="grid grid-cols-2 gap-3">
          <input type="text" name="LOCATION" placeholder="Lokasi proyek" value="${existing?.LOCATION || ''}"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input type="text" name="PIC_NAME" placeholder="Nama PIC" value="${existing?.PIC_NAME || ''}"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
      </div>
      <div class="pt-2 flex justify-end gap-2">
        <button type="button" id="cancel-proj-btn" class="px-4 py-2 border border-slate-300 rounded-lg">Batal</button>
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('cancel-proj-btn').addEventListener('click', closeModal);
  document.getElementById('project-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    if (isEdit) payload.ID = existing.ID;

    try {
      await apiCall(isEdit ? 'PROJECTS.UPDATE' : 'PROJECTS.CREATE', payload);
      showToast(isEdit ? 'Proyek diperbarui.' : 'Proyek berhasil ditambahkan.', 'success');
      closeModal();
      onSuccess();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

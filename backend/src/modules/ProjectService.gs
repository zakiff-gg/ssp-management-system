/**
 * Modul Contoh End-to-End (Phase 1): Master Proyek
 */

function handleProjectModule(ctx, subAction, payload) {
  const repo = new SheetRepository('SSP_PROJECT_DB', 'PROJECTS');

  switch (subAction) {
    case 'LIST': {
      assertPermission(ctx, 'PROJECTS.VIEW');
      const search = String(payload.search || '').toLowerCase();
      const statusFilter = String(payload.status || '');
      return repo.getAll({
        page: payload.page || 1,
        limit: payload.limit || 25,
        filterFn: (item) => {
          const matchStatus = !statusFilter || item.STATUS === statusFilter;
          const matchSearch = !search ||
            String(item.PROJECT_NO).toLowerCase().includes(search) ||
            String(item.PROJECT_NAME).toLowerCase().includes(search) ||
            String(item.CLIENT_NAME).toLowerCase().includes(search);
          return matchStatus && matchSearch;
        }
      });
    }

    case 'GET': {
      assertPermission(ctx, 'PROJECTS.VIEW');
      const item = repo.getById(payload.id);
      if (!item || item.DELETED_AT) throw new Error('Proyek tidak ditemukan.');
      return item;
    }

    case 'CREATE': {
      assertPermission(ctx, 'PROJECTS.CREATE');
      if (!payload.PROJECT_NAME || !payload.CLIENT_NAME) {
        throw new Error('Nama Proyek dan Nama Klien wajib diisi.');
      }

      const projectId = generateUniqueId('PROJECT');
      const year = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy');
      const randSeq = Math.floor(100 + Math.random() * 900);
      const projectNo = payload.PROJECT_NO || `PRJ/SSP/${year}/${randSeq}`;

      const created = repo.insert({
        ID: projectId,
        PROJECT_NO: projectNo,
        PROJECT_NAME: String(payload.PROJECT_NAME).trim(),
        CLIENT_ID: payload.CLIENT_ID || '',
        CLIENT_NAME: String(payload.CLIENT_NAME).trim(),
        LOCATION: String(payload.LOCATION || '').trim(),
        START_DATE: payload.START_DATE || '',
        END_DATE: payload.END_DATE || '',
        CONTRACT_VALUE: Number(payload.CONTRACT_VALUE || 0),
        BUDGET_TOTAL: Number(payload.BUDGET_TOTAL || 0),
        REALIZATION_TOTAL: 0,
        PROGRESS_PCT: 0,
        PIC_NAME: String(payload.PIC_NAME || '').trim(),
        DESCRIPTION: String(payload.DESCRIPTION || '').trim(),
        STATUS: payload.STATUS || 'Planning'
      }, ctx.user.EMAIL, 'PROJECT');

      writeAuditLog(ctx, 'PROJECTS', 'CREATE', created.ID, null, created);
      return created;
    }

    case 'UPDATE': {
      assertPermission(ctx, 'PROJECTS.UPDATE');
      if (!payload.ID) throw new Error('ID Proyek wajib disertakan.');
      const { before, after } = repo.update(payload.ID, {
        PROJECT_NAME: payload.PROJECT_NAME,
        CLIENT_NAME: payload.CLIENT_NAME,
        LOCATION: payload.LOCATION,
        START_DATE: payload.START_DATE,
        END_DATE: payload.END_DATE,
        CONTRACT_VALUE: Number(payload.CONTRACT_VALUE || 0),
        BUDGET_TOTAL: Number(payload.BUDGET_TOTAL || 0),
        PIC_NAME: payload.PIC_NAME,
        DESCRIPTION: payload.DESCRIPTION,
        STATUS: payload.STATUS
      }, ctx.user.EMAIL);

      writeAuditLog(ctx, 'PROJECTS', 'UPDATE', after.ID, before, after);
      return after;
    }

    case 'ARCHIVE': {
      assertPermission(ctx, 'PROJECTS.ARCHIVE');
      if (!payload.ID) throw new Error('ID Proyek wajib disertakan.');
      const { before, after } = repo.softDelete(payload.ID, ctx.user.EMAIL);
      writeAuditLog(ctx, 'PROJECTS', 'ARCHIVE', after.ID, before, after);
      return after;
    }

    default:
      throw new Error('Aksi modul proyek tidak dikenal: ' + subAction);
  }
}

/**
 * Entry Point Web App Google Apps Script & API Router
 */

function doGet(e) {
  return okResponse({
    service: 'SSP Management System Backend',
    version: '1.0.0-phase1',
    env: CONFIG.ENV
  }, 'Backend aktif dan berjalan normal.');
}

function doPost(e) {
  try {
    const rawBody = e && e.postData ? e.postData.contents : '';
    const verified = verifyRequestSecurity(e, rawBody);
    const userCtx = resolveUserContext(verified.auth);
    userCtx.requestId = verified.requestId;

    const action = String(verified.action || '');
    const payload = verified.payload || {};

    // Routing berdasarkan prefix modul
    if (action === 'AUTH.ME') {
      return okResponse({
        user: userCtx.user,
        role: userCtx.role,
        permissions: userCtx.permissions
      }, 'Profil pengguna berhasil dimuat.');
    }

    if (action === 'SYSTEM.BACKUP') {
      assertPermission(userCtx, 'SETTINGS.MANAGE');
      const res = runDailyBackup(userCtx.user.EMAIL);
      writeAuditLog(userCtx, 'SYSTEM', 'BACKUP', res.folderId, null, res.log);
      return okResponse(res, 'Backup database berhasil dijalankan.');
    }

    if (action === 'SYSTEM.AUDIT_LOGS') {
      assertPermission(userCtx, 'SETTINGS.VIEW');
      const auditRepo = new SheetRepository('SSP_SYS_DB', 'SYS_AUDIT_LOG');
      return okResponse(auditRepo.getAll({ page: payload.page || 1, limit: payload.limit || 30 }));
    }

    if (action.startsWith('PROJECTS.')) {
      const subAction = action.replace('PROJECTS.', '');
      const result = handleProjectModule(userCtx, subAction, payload);
      return okResponse(result, 'Operasi proyek berhasil.');
    }

    return errorResponse(404, 'Endpoint action tidak ditemukan: ' + action);

  } catch (err) {
    Logger.log('API Error: ' + err.stack);
    return errorResponse(400, err.message || 'Terjadi kesalahan internal server.');
  }
}

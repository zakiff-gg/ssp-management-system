/**
 * Audit Log Service - Mencatat seluruh perubahan data penting tanpa menyimpan rahasia/password.
 */

function writeAuditLog(ctx, moduleName, action, recordId, beforeObj, afterObj) {
  try {
    const repo = new SheetRepository('SSP_SYS_DB', 'SYS_AUDIT_LOG');
    const sanitize = (obj) => {
      if (!obj) return '';
      const clone = Object.assign({}, obj);
      delete clone.password;
      delete clone.token;
      delete clone.secret;
      return JSON.stringify(clone);
    };

    repo.insert({
      ID: generateUniqueId('AUDIT'),
      REQUEST_ID: ctx.requestId || '',
      USER_ID: ctx.user ? ctx.user.ID : 'UNKNOWN',
      USER_EMAIL: ctx.user ? ctx.user.EMAIL : 'UNKNOWN',
      MODULE: moduleName,
      ACTION: action,
      RECORD_ID: recordId || '',
      BEFORE_DATA: sanitize(beforeObj),
      AFTER_DATA: sanitize(afterObj),
      CREATED_AT: getIsoNow()
    }, ctx.user ? ctx.user.EMAIL : 'SYSTEM', 'AUDIT');
  } catch (err) {
    Logger.log('Gagal menulis audit log: ' + err.message);
  }
}

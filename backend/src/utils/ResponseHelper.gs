/**
 * Standarisasi Format Respons JSON API
 */

function jsonResponse(statusCode, success, message, data, meta) {
  const payload = {
    success: Boolean(success),
    statusCode: statusCode,
    message: message || '',
    data: data !== undefined ? data : null,
    meta: meta || { timestamp: getIsoNow(), env: CONFIG.ENV }
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function okResponse(data, message, meta) {
  return jsonResponse(200, true, message || 'OK', data, meta);
}

function errorResponse(statusCode, message, detail) {
  return jsonResponse(statusCode || 400, false, message, detail || null);
}

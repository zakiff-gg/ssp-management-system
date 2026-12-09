/**
 * Database Engine & Repository Pattern untuk Google Sheets
 * Tidak pernah menggunakan nomor baris sebagai ID dan selalu memakai batch operation.
 */

class SheetRepository {
  constructor(dbName, sheetName) {
    this.dbName = dbName;
    this.sheetName = sheetName;
    this.ss = SpreadsheetApp.openById(getDbId(dbName));
    this.sheet = this.ss.getSheetByName(sheetName);
    if (!this.sheet) {
      throw new Error(`Tabel '${sheetName}' tidak ditemukan di database '${dbName}'.`);
    }
  }

  _getHeaders() {
    const lastCol = this.sheet.getLastColumn();
    if (lastCol === 0) return [];
    return this.sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  }

  _rowToObject(headers, row) {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx];
    });
    return obj;
  }

  _objectToRow(headers, obj) {
    return headers.map(h => (obj[h] !== undefined && obj[h] !== null) ? obj[h] : '');
  }

  getAll(options = {}) {
    const includeDeleted = Boolean(options.includeDeleted);
    const filterFn = options.filterFn || null;
    const page = Number(options.page || 1);
    const limit = Number(options.limit || 50);

    const lastRow = this.sheet.getLastRow();
    const headers = this._getHeaders();
    if (lastRow <= 1 || headers.length === 0) {
      return { items: [], total: 0, page, limit };
    }

    const values = this.sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    let records = values.map(row => this._rowToObject(headers, row));

    if (!includeDeleted && headers.includes('DELETED_AT')) {
      records = records.filter(r => !r.DELETED_AT && r.STATUS !== 'ARCHIVED');
    }

    if (filterFn) {
      records = records.filter(filterFn);
    }

    const total = records.length;
    const startIdx = (page - 1) * limit;
    const paginated = records.slice(startIdx, startIdx + limit);

    return { items: paginated, total, page, limit };
  }

  getById(id) {
    const lastRow = this.sheet.getLastRow();
    const headers = this._getHeaders();
    if (lastRow <= 1) return null;

    const values = this.sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    const idIdx = headers.indexOf('ID');
    if (idIdx === -1) throw new Error('Kolom ID tidak ditemukan pada tabel ' + this.sheetName);

    for (let i = 0; i < values.length; i++) {
      if (String(values[i][idIdx]) === String(id)) {
        return this._rowToObject(headers, values[i]);
      }
    }
    return null;
  }

  insert(record, actorEmail, idPrefix = 'REC') {
    const headers = this._getHeaders();
    const now = getIsoNow();
    const newRecord = Object.assign({}, record);

    if (!newRecord.ID) newRecord.ID = generateUniqueId(idPrefix);
    if (headers.includes('STATUS') && !newRecord.STATUS) newRecord.STATUS = 'ACTIVE';
    if (headers.includes('CREATED_AT')) newRecord.CREATED_AT = now;
    if (headers.includes('CREATED_BY')) newRecord.CREATED_BY = actorEmail || 'SYSTEM';
    if (headers.includes('UPDATED_AT')) newRecord.UPDATED_AT = now;
    if (headers.includes('UPDATED_BY')) newRecord.UPDATED_BY = actorEmail || 'SYSTEM';

    const row = this._objectToRow(headers, newRecord);
    this.sheet.appendRow(row);
    return newRecord;
  }

  batchInsert(records, actorEmail, idPrefix = 'REC') {
    if (!records || records.length === 0) return [];
    const headers = this._getHeaders();
    const now = getIsoNow();
    const prepared = records.map(rec => {
      const item = Object.assign({}, rec);
      if (!item.ID) item.ID = generateUniqueId(idPrefix);
      if (headers.includes('STATUS') && !item.STATUS) item.STATUS = 'ACTIVE';
      if (headers.includes('CREATED_AT')) item.CREATED_AT = now;
      if (headers.includes('CREATED_BY')) item.CREATED_BY = actorEmail || 'SYSTEM';
      if (headers.includes('UPDATED_AT')) item.UPDATED_AT = now;
      if (headers.includes('UPDATED_BY')) item.UPDATED_BY = actorEmail || 'SYSTEM';
      return this._objectToRow(headers, item);
    });

    const startRow = this.sheet.getLastRow() + 1;
    this.sheet.getRange(startRow, 1, prepared.length, headers.length).setValues(prepared);
    return prepared.length;
  }

  update(id, updates, actorEmail) {
    const lastRow = this.sheet.getLastRow();
    const headers = this._getHeaders();
    if (lastRow <= 1) throw new Error('Data tidak ditemukan.');

    const idIdx = headers.indexOf('ID');
    const values = this.sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();

    for (let i = 0; i < values.length; i++) {
      if (String(values[i][idIdx]) === String(id)) {
        const before = this._rowToObject(headers, values[i]);
        const after = Object.assign({}, before, updates);
        after.ID = before.ID; // Proteksi Primary Key
        if (headers.includes('UPDATED_AT')) after.UPDATED_AT = getIsoNow();
        if (headers.includes('UPDATED_BY')) after.UPDATED_BY = actorEmail || 'SYSTEM';

        const rowArr = this._objectToRow(headers, after);
        this.sheet.getRange(i + 2, 1, 1, headers.length).setValues([rowArr]);
        return { before, after };
      }
    }
    throw new Error('Record dengan ID ' + id + ' tidak ditemukan.');
  }

  softDelete(id, actorEmail) {
    return this.update(id, {
      STATUS: 'ARCHIVED',
      DELETED_AT: getIsoNow(),
      DELETED_BY: actorEmail || 'SYSTEM'
    }, actorEmail);
  }
}

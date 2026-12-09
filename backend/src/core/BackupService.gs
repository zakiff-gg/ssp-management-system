/**
 * Backup Otomatis Harian Seluruh Database Spreadsheet ke Folder 00_SYSTEM_BACKUP
 */

function runDailyBackup(actorEmail) {
  const rootId = CONFIG.DRIVE_ROOT_FOLDER_ID;
  if (!rootId) throw new Error('DRIVE_ROOT_FOLDER_ID belum dikonfigurasi.');

  const rootFolder = DriveApp.getFolderById(rootId);
  const backupFolders = rootFolder.getFoldersByName('00_SYSTEM_BACKUP');
  const backupRoot = backupFolders.hasNext() ? backupFolders.next() : rootFolder.createFolder('00_SYSTEM_BACKUP');

  const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd_HHmm');
  const snapshotFolder = backupRoot.createFolder(`BACKUP_${stamp}`);

  const results = [];
  CONFIG.DB_KEYS.forEach(dbKey => {
    const dbId = PropertiesService.getScriptProperties().getProperty(dbKey);
    if (dbId) {
      const file = DriveApp.getFileById(dbId);
      const copy = file.makeCopy(`${file.getName()}_BACKUP_${stamp}`, snapshotFolder);
      results.push({ db: dbKey, backupFileId: copy.getId() });
    }
  });

  const logRepo = new SheetRepository('SSP_SYS_DB', 'SYS_BACKUP_LOG');
  const logEntry = logRepo.insert({
    BACKUP_TYPE: 'FULL_DB_SNAPSHOT',
    TARGET_NAME: `BACKUP_${stamp}`,
    DRIVE_FILE_ID: snapshotFolder.getId(),
    STATUS: 'SUCCESS',
    NOTES: `Berhasil mencadangkan ${results.length} database.`
  }, actorEmail || 'CRON_DAILY', 'BACKUP');

  return { folderId: snapshotFolder.getId(), backedUp: results, log: logEntry };
}

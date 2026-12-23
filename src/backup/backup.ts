import { Platform } from 'react-native';
import { SCHEMA_VERSION } from '../db/database';
import { convertV1Snapshot, DataSnapshot, exportAll, getMeta, replaceAll } from '../db/repo';
import { fileStamp, nowISO } from '../utils/date';
import { syncAllKankExtras } from '../db/kanks';
import { BackupFileInfo, SpendoxNative } from '../native/SpendoxNative';

/** Bump only if the JSON layout changes in a non-compatible way. */
export const BACKUP_FORMAT = 2;
export const BACKUP_FOLDER_NAME = 'spendox-backup';

/** Marker in backups made before the app was renamed (package com.zaimspend): still restored. */
const OLD_APP_MARKER = 'zaimspend';

export interface BackupPayload {
  app: 'spendox';
  format: number;
  schemaVersion: number;
  exportedAt: string;
  sourceDeviceId: string | null;
  platform: string;
  counts: { books: number; categories: number; entries: number };
  data: DataSnapshot;
}

export async function buildBackup(): Promise<BackupPayload> {
  const data = await exportAll();
  return {
    app: 'spendox',
    format: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowISO(),
    sourceDeviceId: await getMeta('device_id'),
    platform: Platform.OS,
    counts: {
      books: data.books.length,
      categories: data.categories.length,
      entries: data.entries.length,
    },
    data,
  };
}

/** Writes a new JSON backup into the spendox-backup folder. */
export async function backupNow(prefix = 'spendox-backup'): Promise<BackupFileInfo> {
  const payload = await buildBackup();
  const name = `${prefix}-${fileStamp()}.json`;
  return SpendoxNative.writeBackup(name, JSON.stringify(payload));
}

export function parseBackup(text: string): BackupPayload {
  let obj: any;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid Spendox backup (not JSON).');
  }
  if (!obj || (obj.app !== 'spendox' && obj.app !== OLD_APP_MARKER) || !obj.data) {
    throw new Error('This file is not a Spendox backup.');
  }
  if (typeof obj.format !== 'number' || obj.format > BACKUP_FORMAT) {
    throw new Error('This backup was made by a newer version of Spendox. Please update the app first.');
  }
  const d = obj.data;
  const keys = obj.format === 1 ? ['categories', 'topups', 'expenses'] : ['categories', 'books', 'petty_wallets', 'entries', 'bank_txns'];
  for (const key of keys) {
    if (!Array.isArray(d[key])) throw new Error(`Backup is damaged (missing ${key}).`);
  }
  return obj as BackupPayload;
}

/**
 * Restores a backup: this phone becomes an exact copy of the backup.
 * A safety backup of the current data is written first (if a backup folder is set and there is data).
 */
export async function restoreBackup(b: BackupPayload, opts: { safetyBackup: boolean }): Promise<void> {
  if (opts.safetyBackup) {
    try {
      const folder = await SpendoxNative.getBackupFolder();
      if (folder) await backupNow('spendox-before-restore');
    } catch (e) {
      console.warn('safety backup failed', e);
    }
  }
  await replaceAll(b.format === 1 ? convertV1Snapshot(b.data) : b.data);
  // Older backups have no Extra loans yet: make them now.
  await syncAllKankExtras();
}

export async function readBackupFile(uri: string): Promise<BackupPayload> {
  const text = await SpendoxNative.readTextFile(uri);
  return parseBackup(text);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

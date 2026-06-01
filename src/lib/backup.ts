import { api } from './api';

export async function createBackup(targetDir?: string) {
  return await api.backup.create(targetDir);
}

export async function chooseBackupDir(): Promise<string | null> {
  return await api.backup.chooseDir();
}

export async function chooseBackupFile(): Promise<string | null> {
  return await api.backup.chooseFile();
}

export async function restoreBackup(zipPath: string) {
  return await api.backup.restore(zipPath);
}

export async function configureAutoBackup(config: { enabled: boolean; intervalHours?: number; targetDir?: string }) {
  return await api.backup.scheduleConfig(config);
}

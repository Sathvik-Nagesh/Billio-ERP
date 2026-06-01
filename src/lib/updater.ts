import { api } from './api';

export async function getVersion(): Promise<string> {
  return await api.app.getVersion();
}

export async function checkForUpdates() {
  return await api.updater.check();
}

export async function downloadUpdate() {
  return await api.updater.download();
}

export async function installUpdate() {
  return await api.updater.install();
}

export function on(event: string, callback: (...args: any[]) => void) {
  api.updater.on(event, callback);
}

export function off(event: string, callback: (...args: any[]) => void) {
  api.updater.off(event, callback);
}

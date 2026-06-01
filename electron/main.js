import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import pkg from 'electron-updater';
const { autoUpdater } = pkg;
import isDev from 'electron-is-dev';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import * as db from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Updater Configuration ────────────────────────────────────────────────────
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;

let mainWindow = null;
let autoBackupTimer = null;

function sendToRenderer(channel, ...args) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, ...args);
  }
}

// ─── Auto Updater Events ──────────────────────────────────────────────────────
autoUpdater.on('checking-for-update', () => sendToRenderer('updater:checking'));
autoUpdater.on('update-available', (info) => sendToRenderer('updater:available', info));
autoUpdater.on('update-not-available', (info) => sendToRenderer('updater:not-available', info));
autoUpdater.on('download-progress', (progress) => sendToRenderer('updater:progress', progress));
autoUpdater.on('update-downloaded', (info) => sendToRenderer('updater:downloaded', info));
autoUpdater.on('error', (err) => sendToRenderer('updater:error', err?.message ?? 'Unknown error'));

// ─── Register All IPC Handlers ────────────────────────────────────────────────
function registerIpcHandlers() {
  // ── App
  ipcMain.handle('app:version', () => app.getVersion());
  ipcMain.handle('app:open-external', (_, url) => shell.openExternal(url));
  ipcMain.handle('app:save-asset', async (_, fileName, base64Data) => {
    const userDataPath = app.getPath('userData');
    const assetsDir = path.join(userDataPath, 'data', 'assets');
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true });
    }
    const filePath = path.join(assetsDir, fileName);
    const buffer = Buffer.from(base64Data.split(',')[1], 'base64');
    fs.writeFileSync(filePath, buffer);
    return `data/assets/${fileName}`; // Return relative path
  });
  ipcMain.handle('app:read-asset', async (_, relPath) => {
    if (!relPath || relPath.startsWith('data:image')) return relPath; // already base64
    const userDataPath = app.getPath('userData');
    const filePath = path.join(userDataPath, relPath);
    if (!fs.existsSync(filePath)) return null;
    const ext = path.extname(filePath).toLowerCase().substring(1) || 'png';
    const buffer = fs.readFileSync(filePath);
    return `data:image/${ext};base64,${buffer.toString('base64')}`;
  });

  // ── Auto-Updater
  ipcMain.handle('updater:check', async () => {
    if (isDev) return { status: 'dev-mode', message: 'Disabled in development.' };
    try { await autoUpdater.checkForUpdates(); return { status: 'checking' }; }
    catch (err) { return { status: 'error', message: err?.message }; }
  });
  ipcMain.handle('updater:download', async () => {
    try { await autoUpdater.downloadUpdate(); return { status: 'downloading' }; }
    catch (err) { return { status: 'error', message: err?.message }; }
  });
  ipcMain.handle('updater:install', () => autoUpdater.quitAndInstall(false, true));

  // ── School Settings
  ipcMain.handle('db:school:get', () => db.getSchoolSettings());
  ipcMain.handle('db:school:update', (_, data) => db.updateSchoolSettings(data));

  // ── Classes & Sections
  ipcMain.handle('db:classes:get', () => db.getClasses());
  ipcMain.handle('db:classes:add', (_, name) => db.addClass(name));
  ipcMain.handle('db:classes:update', (_, id, name) => db.updateClass(id, name));
  ipcMain.handle('db:classes:delete', (_, id) => db.deleteClass(id));
  ipcMain.handle('db:sections:get', () => db.getSections());
  ipcMain.handle('db:sections:add', (_, name) => db.addSection(name));
  ipcMain.handle('db:sections:update', (_, id, name) => db.updateSection(id, name));
  ipcMain.handle('db:sections:delete', (_, id) => db.deleteSection(id));

  // ── Students
  ipcMain.handle('db:students:list', (_, filters) => db.getStudents(filters));
  ipcMain.handle('db:students:get', (_, id) => db.getStudentById(id));
  ipcMain.handle('db:students:create', (_, data) => db.createStudent(data));
  ipcMain.handle('db:students:update', (_, id, data) => db.updateStudent(id, data));
  ipcMain.handle('db:students:delete', (_, id) => db.deleteStudent(id));

  // ── Fee Categories
  ipcMain.handle('db:feeCategories:list', () => db.getFeeCategories());
  ipcMain.handle('db:feeCategories:listAll', () => db.getAllFeeCategories());
  ipcMain.handle('db:feeCategories:create', (_, data) => db.createFeeCategory(data));
  ipcMain.handle('db:feeCategories:update', (_, id, data) => db.updateFeeCategory(id, data));
  ipcMain.handle('db:feeCategories:delete', (_, id) => db.deleteFeeCategory(id));

  // ── Fee Structures
  ipcMain.handle('db:feeStructures:list', (_, academicYear) => db.getFeeStructures(academicYear));
  ipcMain.handle('db:feeStructures:upsert', (_, classId, catId, year, amount) => db.upsertFeeStructure(classId, catId, year, amount));
  ipcMain.handle('db:feeStructures:delete', (_, id) => db.deleteFeeStructure(id));

  // ── Installment Plans
  ipcMain.handle('db:installments:get', (_, feeStructureId) => db.getInstallments(feeStructureId));
  ipcMain.handle('db:installments:set', (_, feeStructureId, installments) => db.setInstallments(feeStructureId, installments));

  // ── Student Installments (Phase 2)
  ipcMain.handle('db:studentInstallments:list', (_, studentId, year) => db.getStudentInstallments(studentId, year));
  ipcMain.handle('db:studentInstallments:generateForClass', (_, classId, year) => db.generateInstallmentsForClass(classId, year));
  ipcMain.handle('db:studentInstallments:update', (_, id, data) => db.updateStudentInstallment(id, data));
  ipcMain.handle('db:studentInstallments:getPendingCount', (_, year) => db.getPendingInstallmentsCount(year));

  // ── Fee Invoices
  ipcMain.handle('db:invoices:list', (_, filters) => db.getInvoices(filters));
  ipcMain.handle('db:invoices:get', (_, id) => db.getInvoiceById(id));
  ipcMain.handle('db:invoices:items', (_, id) => db.getInvoiceItems(id));
  ipcMain.handle('db:invoices:create', (_, invoice, items) => db.createInvoice(invoice, items));
  ipcMain.handle('db:invoices:updatePayment', (_, id, amount, mode, ref) => db.updateInvoicePayment(id, amount, mode, ref));
  ipcMain.handle('db:invoices:delete', (_, id) => db.deleteInvoice(id));
  ipcMain.handle('db:invoices:nextReceiptNumber', (_, year) => db.getNextReceiptNumber(year));

  // ── Dashboard & Reports
  ipcMain.handle('db:dashboard:stats', (_, year) => db.getDashboardStats(year));
  ipcMain.handle('db:reports:collection', (_, filters) => db.getCollectionReport(filters));
  ipcMain.handle('db:reports:pending', (_, year) => db.getPendingFeesReport(year));
  ipcMain.handle('db:reports:monthlyTrend', (_, year) => db.getMonthlyCollectionTrend(year));
  ipcMain.handle('db:reports:classWise', (_, year) => db.getClassWiseCollection(year));

  // ── Reminder Templates
  ipcMain.handle('db:reminders:list', () => db.getReminderTemplates());
  ipcMain.handle('db:reminders:update', (_, id, data) => db.updateReminderTemplate(id, data));
  ipcMain.handle('db:reminders:defaulters', (_, academicYear, filter) => db.getDefaulters(academicYear, filter));

  // ── Global Search
  ipcMain.handle('db:search:index', () => db.getGlobalSearchIndex());

  // ── Backup
  ipcMain.handle('backup:create', async (_, targetDir) => {
    return createBackup(targetDir);
  });
  ipcMain.handle('backup:restore', async (_, zipPath) => {
    return restoreBackup(zipPath);
  });
  ipcMain.handle('backup:chooseDir', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: 'Choose Backup Location'
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle('backup:chooseFile', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'Billio Backup', extensions: ['zip'] }],
      title: 'Select Backup File to Restore'
    });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle('backup:scheduleConfig', (_, config) => {
    configureAutoBackup(config);
    return { ok: true };
  });
}

// ─── Backup Functions ─────────────────────────────────────────────────────────
async function createBackup(targetDir) {
  try {
    const userDataPath = app.getPath('userData');
    const dbPath = db.getDatabasePath(userDataPath);
    if (!fs.existsSync(dbPath)) return { success: false, error: 'Database file not found.' };

    const dbBuffer = fs.readFileSync(dbPath);
    const settings = db.getSchoolSettings();
    const schoolName = (settings?.name || 'School').replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Billio_Backup_${schoolName}_${dateStr}.zip`;

    const zip = new JSZip();
    zip.file('database.db', dbBuffer);
    zip.file('backup_manifest.json', JSON.stringify({
      version: 1,
      app_version: app.getVersion(),
      created_at: new Date().toISOString(),
      school_name: settings?.name,
    }));

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    const outPath = path.join(targetDir || userDataPath, filename);
    fs.writeFileSync(outPath, zipBuffer);
    return { success: true, path: outPath, filename };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function restoreBackup(zipPath) {
  try {
    const zipBuffer = fs.readFileSync(zipPath);
    const zip = await JSZip.loadAsync(zipBuffer);

    if (!zip.files['database.db'] || !zip.files['backup_manifest.json']) {
      return { success: false, error: 'Invalid backup file. Missing required files.' };
    }

    const manifest = JSON.parse(await zip.files['backup_manifest.json'].async('string'));
    if (manifest.version !== 1) {
      return { success: false, error: `Incompatible backup version: ${manifest.version}` };
    }

    // Auto-backup before restore
    const userDataPath = app.getPath('userData');
    await createBackup(userDataPath);

    // Close DB, overwrite, reopen
    db.closeDatabase();
    const dbBuffer = await zip.files['database.db'].async('nodebuffer');
    const dbPath = db.getDatabasePath(userDataPath);
    fs.writeFileSync(dbPath, dbBuffer);
    db.initDatabase(userDataPath);

    return { success: true, manifest };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// ─── Auto Backup Scheduler ────────────────────────────────────────────────────
function configureAutoBackup({ enabled, intervalHours = 24, targetDir }) {
  if (autoBackupTimer) { clearInterval(autoBackupTimer); autoBackupTimer = null; }
  if (!enabled) return;
  const ms = intervalHours * 60 * 60 * 1000;
  autoBackupTimer = setInterval(async () => {
    const dir = targetDir || app.getPath('userData');
    await createBackup(dir);
    sendToRenderer('backup:auto-completed', { timestamp: new Date().toISOString() });
  }, ms);
}

// ─── Window Creation ──────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    title: 'Billio — School Fee Management',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.js'),
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:1420');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  // Initialize database
  const userDataPath = app.getPath('userData');
  db.initDatabase(userDataPath);

  registerIpcHandlers();
  createWindow();

  // Load backup schedule from settings
  const settings = db.getSchoolSettings();
  if (settings?.auto_backup_enabled) {
    configureAutoBackup({
      enabled: true,
      intervalHours: settings.auto_backup_interval_hours || 24,
      targetDir: settings.auto_backup_dir || null,
    });
  }

  // Silently check for updates 5s after launch (not in dev)
  if (!isDev) {
    setTimeout(() => { autoUpdater.checkForUpdates().catch(() => {}); }, 5000);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    db.closeDatabase();
    app.quit();
  }
});

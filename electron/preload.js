const { contextBridge, ipcRenderer } = require('electron');

// ─── Expose window.api to renderer ───────────────────────────────────────────
contextBridge.exposeInMainWorld('api', {

  // ── App
  app: {
    getVersion: () => ipcRenderer.invoke('app:version'),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
    saveAsset: (fileName, base64Data) => ipcRenderer.invoke('app:save-asset', fileName, base64Data),
    readAsset: (relPath) => ipcRenderer.invoke('app:read-asset', relPath),
  },

  // ── Auto-Updater
  updater: {
    check: () => ipcRenderer.invoke('updater:check'),
    download: () => ipcRenderer.invoke('updater:download'),
    install: () => ipcRenderer.invoke('updater:install'),
    on: (event, callback) => {
      const validEvents = ['checking', 'available', 'not-available', 'progress', 'downloaded', 'error'];
      if (validEvents.includes(event)) {
        ipcRenderer.on(`updater:${event}`, (_, ...args) => callback(...args));
      }
    },
    off: (event, callback) => ipcRenderer.removeListener(`updater:${event}`, callback),
  },

  // ── Database: School Settings
  school: {
    get: () => ipcRenderer.invoke('db:school:get'),
    update: (data) => ipcRenderer.invoke('db:school:update', data),
  },

  // ── Database: Classes & Sections
  classes: {
    list: () => ipcRenderer.invoke('db:classes:get'),
    add: (name) => ipcRenderer.invoke('db:classes:add', name),
    update: (id, name) => ipcRenderer.invoke('db:classes:update', id, name),
    delete: (id) => ipcRenderer.invoke('db:classes:delete', id),
  },
  sections: {
    list: () => ipcRenderer.invoke('db:sections:get'),
    add: (name) => ipcRenderer.invoke('db:sections:add', name),
    update: (id, name) => ipcRenderer.invoke('db:sections:update', id, name),
    delete: (id) => ipcRenderer.invoke('db:sections:delete', id),
  },

  // ── Database: Students
  students: {
    list: (filters) => ipcRenderer.invoke('db:students:list', filters),
    get: (id) => ipcRenderer.invoke('db:students:get', id),
    create: (data) => ipcRenderer.invoke('db:students:create', data),
    update: (id, data) => ipcRenderer.invoke('db:students:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:students:delete', id),
  },

  // ── Database: Fee Categories
  feeCategories: {
    list: () => ipcRenderer.invoke('db:feeCategories:list'),
    listAll: () => ipcRenderer.invoke('db:feeCategories:listAll'),
    create: (data) => ipcRenderer.invoke('db:feeCategories:create', data),
    update: (id, data) => ipcRenderer.invoke('db:feeCategories:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:feeCategories:delete', id),
  },

  // ── Database: Fee Structures
  feeStructures: {
    list: (academicYear) => ipcRenderer.invoke('db:feeStructures:list', academicYear),
    upsert: (classId, catId, year, amount) => ipcRenderer.invoke('db:feeStructures:upsert', classId, catId, year, amount),
    delete: (id) => ipcRenderer.invoke('db:feeStructures:delete', id),
  },

  // ── Database: Installment Plans (Templates)
  installments: {
    get: (feeStructureId) => ipcRenderer.invoke('db:installments:get', feeStructureId),
    set: (feeStructureId, installments) => ipcRenderer.invoke('db:installments:set', feeStructureId, installments),
  },

  // ── Database: Student Installments (Actual assigned dues)
  studentInstallments: {
    list: (studentId, year) => ipcRenderer.invoke('db:studentInstallments:list', studentId, year),
    generateForClass: (classId, year) => ipcRenderer.invoke('db:studentInstallments:generateForClass', classId, year),
    update: (id, data) => ipcRenderer.invoke('db:studentInstallments:update', id, data),
    getPendingCount: (year) => ipcRenderer.invoke('db:studentInstallments:getPendingCount', year),
  },

  // ── Database: Fee Invoices
  invoices: {
    list: (filters) => ipcRenderer.invoke('db:invoices:list', filters),
    get: (id) => ipcRenderer.invoke('db:invoices:get', id),
    items: (id) => ipcRenderer.invoke('db:invoices:items', id),
    create: (invoice, items) => ipcRenderer.invoke('db:invoices:create', invoice, items),
    updatePayment: (id, amount, mode, ref) => ipcRenderer.invoke('db:invoices:updatePayment', id, amount, mode, ref),
    delete: (id) => ipcRenderer.invoke('db:invoices:delete', id),
    nextReceiptNumber: (year) => ipcRenderer.invoke('db:invoices:nextReceiptNumber', year),
  },

  // ── Dashboard & Reports
  dashboard: {
    stats: (year) => ipcRenderer.invoke('db:dashboard:stats', year),
  },
  reports: {
    collection: (filters) => ipcRenderer.invoke('db:reports:collection', filters),
    pending: (year) => ipcRenderer.invoke('db:reports:pending', year),
    monthlyTrend: (year) => ipcRenderer.invoke('db:reports:monthlyTrend', year),
    classWise: (year) => ipcRenderer.invoke('db:reports:classWise', year),
  },

  // ── Reminder Templates
  reminders: {
    list: () => ipcRenderer.invoke('db:reminders:list'),
    update: (id, data) => ipcRenderer.invoke('db:reminders:update', id, data),
    defaulters: (year, filter) => ipcRenderer.invoke('db:reminders:defaulters', year, filter),
  },

  // ── Backup
  backup: {
    create: (targetDir) => ipcRenderer.invoke('backup:create', targetDir),
    restore: (zipPath) => ipcRenderer.invoke('backup:restore', zipPath),
    chooseDir: () => ipcRenderer.invoke('backup:chooseDir'),
    chooseFile: () => ipcRenderer.invoke('backup:chooseFile'),
    scheduleConfig: (config) => ipcRenderer.invoke('backup:scheduleConfig', config),
    onAutoCompleted: (callback) => ipcRenderer.on('backup:auto-completed', (_, data) => callback(data)),
  },

  // ── Global Search Index
  search: {
    getIndex: () => ipcRenderer.invoke('db:search:index'),
  },
});

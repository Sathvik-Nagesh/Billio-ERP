import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { useAppSettingsStore } from '@/stores/useAppSettingsStore';
import type { SchoolSettings } from '@/types';
import { Button, Input, Select, AssetImage } from '@/components/ui';
import { Save, Upload, X, Shield, RefreshCw, Smartphone, Download, Info } from 'lucide-react';
import { createBackup, restoreBackup } from '@/lib/backup';
import { checkForUpdates, on, off } from '@/lib/updater';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { school, loadSchool, updateSchool } = useSchoolStore();
  const { dateFormat, setDateFormat } = useAppSettingsStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const sealInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState<Partial<SchoolSettings>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const [appVersion, setAppVersion] = useState<string>('Loading...');

  useEffect(() => {
    async function init() {
      try {
        const v = await api.app.getVersion();
        setAppVersion(v);
      } catch (e) {
        setAppVersion('Browser Mode');
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (school) {
      setFormData(school);
    }
  }, [school]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'logo' | 'signature' | 'seal') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      if (window.api?.app?.saveAsset) {
        const path = await window.api.app.saveAsset(`${fieldName}_${Date.now()}.png`, base64);
        setFormData(prev => ({ ...prev, [fieldName]: path }));
      } else {
        setFormData(prev => ({ ...prev, [fieldName]: base64 }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleIdCardSettingChange = (field: string, value: any) => {
    setFormData(prev => {
      const current = prev.id_card_settings ? JSON.parse(prev.id_card_settings) : {};
      return { ...prev, id_card_settings: JSON.stringify({ ...current, [field]: value }) };
    });
  };

  const handleReceiptWatermarkChange = (field: string, value: any) => {
    setFormData(prev => {
      const current = prev.receipt_watermark_settings ? JSON.parse(prev.receipt_watermark_settings) : {};
      return { ...prev, receipt_watermark_settings: JSON.stringify({ ...current, [field]: value }) };
    });
  };  const [updateStatus, setUpdateStatus] = useState<'idle'|'checking'|'available'|'downloading'|'ready'|'up-to-date'|'error'>('idle');
  const [updateProgress, setUpdateProgress] = useState(0);

  const handleCheckForUpdates = async () => {
    setUpdateStatus('checking');
    let isCompleted = false;

    const timeout = setTimeout(() => {
      if (!isCompleted) {
        setUpdateStatus('error');
        toast.error('Unable to check for updates. Please verify internet connection.');
        cleanup();
      }
    }, 10000);
    
    const cleanup = () => {
      isCompleted = true;
      clearTimeout(timeout);
      off('available', handleAvailable);
      off('not-available', handleNotAvailable);
      off('error', handleError);
      off('progress', handleProgress);
      off('downloaded', handleDownloaded);
    };

    const handleAvailable = () => {
      setUpdateStatus('available');
      toast.info('Update available! Downloading...');
    };
    const handleNotAvailable = () => {
      setUpdateStatus('up-to-date');
      cleanup();
    };
    const handleError = (err: any) => {
      setUpdateStatus('error');
      toast.error(`Update error: ${err || 'Network error'}`);
      cleanup();
    };
    const handleProgress = (progressObj: any) => {
      setUpdateStatus('downloading');
      if (progressObj?.percent) setUpdateProgress(progressObj.percent);
    };
    const handleDownloaded = () => {
      setUpdateStatus('ready');
      toast.success('Update downloaded and ready to install.');
      cleanup();
    };
    
    on('available', handleAvailable);
    on('not-available', handleNotAvailable);
    on('error', handleError);
    on('progress', handleProgress);
    on('downloaded', handleDownloaded);
    
    try {
      const res = await checkForUpdates();
      if (res?.status === 'dev-mode') {
        setUpdateStatus('up-to-date');
        toast.info('Update check disabled in development mode.');
        cleanup();
      } else if (res?.status === 'error') {
        setUpdateStatus('error');
        toast.error(`Unable to check for updates: ${res.message || 'Unknown error'}`);
        cleanup();
      }
    } catch (e: any) {
      setUpdateStatus('error');
      toast.error(`Unable to check for updates: ${e.message || 'Unknown error'}`);
      cleanup();
    }
  };
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSchool(formData);
      toast.success('Settings saved successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackup = async () => {
    setBackupStatus('Creating backup...');
    try {
      const res = await createBackup();
      if (res.success) {
        setBackupStatus(`Backup saved to: ${res.path}`);
        localStorage.setItem('lastBackupDate', new Date().toISOString());
        // Dispatch custom event to notify Sidebar without reload
        window.dispatchEvent(new Event('backup_completed'));
      } else {
        setBackupStatus('Backup failed or cancelled');
      }
    } catch (err) {
      setBackupStatus('Error creating backup');
    }
  };

  const handleRestore = async () => {
    if (confirm('Warning: Restoring will overwrite all current data and restart the app. Are you sure?')) {
      try {
        const file = await api.backup.chooseFile();
        if (file) {
          setBackupStatus('Restoring backup...');
          await restoreBackup(file);
        }
      } catch (err) {
        setBackupStatus('Restore failed');
      }
    }
  };

  return (
    <div className="p-6 w-full space-y-6">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">School Settings</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">Manage school profile, templates, and application settings.</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 min-w-[120px]">
          {isSaving ? 'Saving...' : <><Save size={16} className="mr-2" /> Save Changes</>}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: School Profile */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-lg font-semibold border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">School Profile</h3>
            
            <div className="flex gap-6 mb-6">
              <div className="w-32 h-32 rounded-lg bg-gray-100 dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-600 flex items-center justify-center overflow-hidden relative group shrink-0">
                {formData.logo ? (
                  <>
                    <AssetImage src={formData.logo} alt="School Logo" className="w-full h-full object-contain p-2" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, logo: '' }))} className="text-white hover:text-red-400 p-2">
                        <X size={24} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-4">
                    <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                    <span className="text-xs text-gray-500">School Logo</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={(e) => handleAssetUpload(e, 'logo')} />
              </div>
              <div className="pt-2">
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Upload Logo
                </Button>
                <p className="text-xs text-gray-500 mt-2 max-w-[200px]">
                  Recommended size: 256x256px. Will be displayed on all fee receipts and ID cards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="flex gap-4">
                <div className="w-24 h-24 rounded-lg bg-gray-100 dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-600 flex items-center justify-center overflow-hidden relative group shrink-0">
                  {formData.signature ? (
                    <>
                      <AssetImage src={formData.signature} alt="Principal Signature" className="w-full h-full object-contain p-2" />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, signature: '' }))} className="text-white hover:text-red-400 p-2"><X size={20} /></button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-2"><Upload size={16} className="mx-auto text-gray-400 mb-1" /><span className="text-[10px] text-gray-500">Signature</span></div>
                  )}
                  <input type="file" accept="image/*" className="hidden" ref={signatureInputRef} onChange={(e) => handleAssetUpload(e, 'signature')} />
                </div>
                <div className="pt-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => signatureInputRef.current?.click()}>Upload Signature</Button>
                  <p className="text-[10px] text-gray-500 mt-1 max-w-[150px]">Transparent PNG preferred.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-24 h-24 rounded-lg bg-gray-100 dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-600 flex items-center justify-center overflow-hidden relative group shrink-0">
                  {formData.seal ? (
                    <>
                      <AssetImage src={formData.seal} alt="School Seal" className="w-full h-full object-contain p-2" />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, seal: '' }))} className="text-white hover:text-red-400 p-2"><X size={20} /></button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-2"><Upload size={16} className="mx-auto text-gray-400 mb-1" /><span className="text-[10px] text-gray-500">School Seal</span></div>
                  )}
                  <input type="file" accept="image/*" className="hidden" ref={sealInputRef} onChange={(e) => handleAssetUpload(e, 'seal')} />
                </div>
                <div className="pt-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => sealInputRef.current?.click()}>Upload Seal</Button>
                  <p className="text-[10px] text-gray-500 mt-1 max-w-[150px]">Transparent PNG preferred.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">School Name</label>
                <Input name="name" value={formData.name || ''} onChange={handleChange} required />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Address</label>
                <textarea 
                  name="address" 
                  value={formData.address || ''} 
                  onChange={handleChange} 
                  className="w-full rounded-md border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone Number</label>
                <Input name="phone" value={formData.phone || ''} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <Input name="email" value={formData.email || ''} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Website</label>
                <Input name="website" value={formData.website || ''} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tax / GST Number (Optional)</label>
                <Input name="gstin" value={formData.gstin || ''} onChange={handleChange} />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-lg font-semibold border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">Payment & UPI Setup</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 flex items-center gap-2"><Smartphone size={16} /> UPI ID (for QR codes)</label>
                <Input name="upi_id" value={formData.upi_id || ''} onChange={handleChange} placeholder="e.g. school@sbi" />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium">Default Receipt Note</label>
                  <select 
                    onChange={(e) => {
                      if (e.target.value) {
                        setFormData(prev => ({ ...prev, terms_conditions: e.target.value }));
                      }
                    }}
                    className="text-xs border border-[var(--color-border)] rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)] px-2 py-0.5 max-w-[150px] focus:outline-none cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>Select Preset...</option>
                    <option value="Fees once paid are non-refundable and non-transferable.">Non-Refundable</option>
                    <option value="Please pay fees by the 10th of every month to avoid a late fee penalty of ₹50 per day.">Late Fee Policy</option>
                    <option value="Receipt is subject to realization of cheque/draft. Term fees are non-refundable.">Cheque/Draft Policy</option>
                    <option value="This is a computer-generated receipt and does not require a physical signature.">Computer Generated</option>
                    <option value="Admission and registration charges are completely non-refundable.">No Admission Refund</option>
                  </select>
                </div>
                <Input name="terms_conditions" value={formData.terms_conditions || ''} onChange={handleChange} placeholder="e.g. Fees once paid are not refundable" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Bank Details (Optional - shown on receipt)</label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Bank Name</label>
                    <Input name="bank_name" value={formData.bank_name || ''} onChange={handleChange} placeholder="e.g. SBI" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">IFSC Code</label>
                    <Input name="ifsc_code" value={formData.ifsc_code || ''} onChange={handleChange} placeholder="e.g. SBIN0001234" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1">Account Number</label>
                    <Input name="account_number" value={formData.account_number || ''} onChange={handleChange} placeholder="e.g. 1234567890" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: App Settings & Admin */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-lg font-semibold border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">Application Preferences</h3>
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">General Options</h4>
              <div>
                <label className="block text-sm font-medium mb-1">Date Format</label>
                <Select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)}>
                  <option value="dd/MM/yyyy">DD/MM/YYYY (Indian)</option>
                  <option value="MM/dd/yyyy">MM/DD/YYYY (US)</option>
                  <option value="yyyy-MM-dd">YYYY-MM-DD (ISO)</option>
                </Select>
              </div>

              <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mt-4">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Receipt Number Generator</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Prefix</label>
                    <Input name="receipt_prefix" value={formData.receipt_prefix || 'REC'} onChange={handleChange} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Year Format</label>
                    <Select name="receipt_year_format" value={formData.receipt_year_format || 'FY'} onChange={(e) => setFormData(prev => ({ ...prev, receipt_year_format: e.target.value as any }))}>
                      <option value="FY">Financial Year (e.g. 2526)</option>
                      <option value="YYYY">Full Year (e.g. 2025)</option>
                      <option value="YY">Short Year (e.g. 25)</option>
                      <option value="NONE">None</option>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mt-4">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Admission Number Generator</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Prefix</label>
                    <Input name="admission_prefix" value={formData.admission_prefix || 'ADM'} onChange={handleChange} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Year Format</label>
                    <Select name="admission_year_format" value={formData.admission_year_format || 'YYYY'} onChange={(e) => setFormData(prev => ({ ...prev, admission_year_format: e.target.value as any }))}>
                      <option value="FY">Financial Year (e.g. 2526)</option>
                      <option value="YYYY">Full Year (e.g. 2025)</option>
                      <option value="YY">Short Year (e.g. 25)</option>
                      <option value="NONE">None</option>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium mb-1">Number Padding (e.g. 4 for 0001)</label>
                    <Input type="number" name="admission_padding" value={formData.admission_padding || 4} onChange={handleChange} min={1} max={6} />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mt-4">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">ID Card Settings</h4>
                <div className="space-y-3">
                  {(() => {
                    let settings: any = {};
                    try { settings = formData.id_card_settings ? JSON.parse(formData.id_card_settings) : {}; } catch(e){}
                    const isChecked = (key: string, def = true) => settings[key] !== undefined ? settings[key] : def;
                    return (
                      <>
                        <div className="flex gap-4 mb-4">
                          <label className="flex items-center gap-2 text-sm">
                            <input type="radio" name="orientation" checked={settings.orientation !== 'landscape'} onChange={() => handleIdCardSettingChange('orientation', 'portrait')} />
                            Portrait
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="radio" name="orientation" checked={settings.orientation === 'landscape'} onChange={() => handleIdCardSettingChange('orientation', 'landscape')} />
                            Landscape
                          </label>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showBloodGroup')} onChange={(e) => handleIdCardSettingChange('showBloodGroup', e.target.checked)} /> Show Blood Group
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showParentNumber')} onChange={(e) => handleIdCardSettingChange('showParentNumber', e.target.checked)} /> Show Parent No.
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showAddress')} onChange={(e) => handleIdCardSettingChange('showAddress', e.target.checked)} /> Show Address
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showQRCode')} onChange={(e) => handleIdCardSettingChange('showQRCode', e.target.checked)} /> Show QR Code
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showSignature')} onChange={(e) => handleIdCardSettingChange('showSignature', e.target.checked)} /> Show Signature
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={isChecked('showSeal')} onChange={(e) => handleIdCardSettingChange('showSeal', e.target.checked)} /> Show Seal
                          </label>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mt-4">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Receipt Watermark</h4>
                <div className="space-y-3">
                  {(() => {
                    let wSettings: any = {};
                    try { wSettings = formData.receipt_watermark_settings ? JSON.parse(formData.receipt_watermark_settings) : {}; } catch(e){}
                    return (
                      <>
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input type="checkbox" checked={wSettings.enabled || false} onChange={(e) => handleReceiptWatermarkChange('enabled', e.target.checked)} />
                          Enable Watermark
                        </label>
                        {wSettings.enabled && (
                          <>
                            <div className="flex gap-4">
                              <label className="flex items-center gap-2 text-sm">
                                <input type="radio" name="wType" checked={wSettings.type === 'text'} onChange={() => handleReceiptWatermarkChange('type', 'text')} />
                                Text
                              </label>
                              <label className="flex items-center gap-2 text-sm">
                                <input type="radio" name="wType" checked={wSettings.type === 'image'} onChange={() => handleReceiptWatermarkChange('type', 'image')} />
                                Image
                              </label>
                            </div>

                            {wSettings.type === 'text' && (
                              <Input placeholder="Watermark Text (e.g. SCHOOL NAME)" value={wSettings.text || ''} onChange={(e) => handleReceiptWatermarkChange('text', e.target.value)} />
                            )}
                            {wSettings.type === 'image' && (
                              <Select value={wSettings.imageSource || 'none'} onChange={(e) => handleReceiptWatermarkChange('imageSource', e.target.value)}>
                                <option value="none">Select source...</option>
                                <option value="logo">School Logo</option>
                                <option value="seal">School Seal</option>
                              </Select>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                              <label className="flex items-center gap-2 text-xs">
                                <input type="checkbox" checked={wSettings.autoPaid ?? true} onChange={(e) => handleReceiptWatermarkChange('autoPaid', e.target.checked)} />
                                Auto 'PAID' status
                              </label>
                              <label className="flex items-center gap-2 text-xs">
                                <input type="checkbox" checked={wSettings.autoDuplicate ?? false} onChange={(e) => handleReceiptWatermarkChange('autoDuplicate', e.target.checked)} />
                                Auto 'DUPLICATE'
                              </label>
                            </div>
                          </>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm border-t-4 border-t-blue-500">
            <h3 className="text-lg font-semibold flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">
              <Shield size={18} className="text-blue-500" /> Database & Admin
            </h3>
            
            <div className="space-y-4">
              <div>
                <Button variant="outline" onClick={handleBackup} className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-800 justify-start">
                  <Download size={16} className="mr-2" /> Backup Database Now
                </Button>
                {backupStatus && <p className="text-xs text-gray-500 mt-2 px-1 break-all">{backupStatus}</p>}
              </div>
              
              <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
                <Button variant="outline" onClick={handleRestore} className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200 dark:border-red-900/50 justify-start">
                  <RefreshCw size={16} className="mr-2" /> Restore Database
                </Button>
                <p className="text-xs text-red-500 mt-2 px-1">Warning: Will overwrite current data.</p>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
                <Button 
                  variant="outline" 
                  onClick={handleCheckForUpdates} 
                  disabled={updateStatus === 'checking' || updateStatus === 'downloading'}
                  className="w-full justify-start mb-2"
                >
                  <RefreshCw size={16} className={`mr-2 ${(updateStatus === 'checking' || updateStatus === 'downloading') ? 'animate-spin' : ''}`} />
                  {updateStatus === 'checking' ? 'Checking...' : updateStatus === 'downloading' ? 'Downloading Update...' : 'Check for Updates'}
                </Button>
                
                {updateStatus === 'downloading' && (
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2 overflow-hidden">
                    <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${updateProgress}%` }}></div>
                  </div>
                )}
                
                {updateStatus === 'ready' && (
                  <p className="text-xs text-green-600 mt-2 font-medium">Update ready. Restart the app to install.</p>
                )}
                {updateStatus === 'up-to-date' && (
                  <p className="text-xs text-gray-500 mt-2">You are on the latest version.</p>
                )}
                {updateStatus === 'error' && (
                  <p className="text-xs text-red-500 mt-2">Failed to check for updates.</p>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Full Width Row for About */}
        <div className="mt-8 bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm border-t-4 border-t-purple-500">
          <h3 className="text-lg font-semibold flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">
            <Info size={18} className="text-purple-500" /> About & Diagnostics
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Version</p>
              <p className="font-semibold text-gray-900 dark:text-white">{appVersion}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Build Date</p>
              <p className="font-semibold text-gray-900 dark:text-white">{/* Using generic current build logic or static for now since it's injected later */}03 Jun 2026</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">License Status</p>
              <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                Lifetime <span className="w-2 h-2 rounded-full bg-green-500"></span>
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Repository</p>
              <p className="font-semibold text-gray-900 dark:text-white">Billio-ERP</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-500 flex justify-between">
            <p>Rollback Available: None (Phase 2)</p>
            <p>Sathvik-Nagesh © 2026</p>
          </div>
        </div>

      </div>
    </div>
  );
}

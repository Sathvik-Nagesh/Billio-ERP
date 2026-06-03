import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { useAppStore } from '@/stores/useAppStore';
import type { Student, Class, Section } from '@/types';
import { Button, Select } from '@/components/ui';
import { Printer, RefreshCw, Download, ChevronDown, LayoutTemplate, SlidersHorizontal, UserSquare, Save, Undo2, RotateCcw, BookmarkPlus, X, FileText, Users } from 'lucide-react';
import { generateStudentQR } from '@/lib/utils/qrCode';
import html2pdf from 'html2pdf.js';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';

import { IDCardConfig, DEFAULT_ID_CARD_CONFIG, ModernTemplate, ClassicTemplate, CBSETemplate, PremiumTemplate, MinimalTemplate } from '@/templates/id-cards';

export default function IDCardsPage() {
  const [searchParams] = useSearchParams();
  const initialStudentId = searchParams.get('studentId');
  
  const { school, loadSchool } = useSchoolStore();
  const { academicYear } = useAppStore();
  
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  
  const [classId, setClassId] = useState<number | ''>('');
  const [sectionId, setSectionId] = useState<number | ''>('');
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  
  const [qrCodes, setQrCodes] = useState<Record<number, string>>({});
  const [isExporting, setIsExporting] = useState(false);
  const [cardSide, setCardSide] = useState<'front' | 'back' | 'both'>('front');
  const [showDesigner, setShowDesigner] = useState(false);

  // Initialize Config & History
  const [config, setConfig] = useState<IDCardConfig>(DEFAULT_ID_CARD_CONFIG);
  const [history, setHistory] = useState<IDCardConfig[]>([]);

  useEffect(() => {
    if (school?.id_card_settings) {
      try {
        const saved = JSON.parse(school.id_card_settings);
        setConfig(prev => ({ ...prev, ...saved }));
      } catch (e) {
        // ignore JSON parse error
      }
    }
  }, [school]);

  const updateConfig = (updates: Partial<IDCardConfig>) => {
    setHistory(prev => [...prev.slice(-19), config]); // keep 20 steps
    setConfig(prev => ({ ...prev, ...updates }));
  };

  const undo = () => {
    if (history.length > 0) {
      setConfig(history[history.length - 1]);
      setHistory(prev => prev.slice(0, -1));
    }
  };

  const resetConfig = () => {
    setConfig(DEFAULT_ID_CARD_CONFIG);
    setHistory([]);
  };

  const saveSettings = async () => {
    await api.school.update({ id_card_settings: JSON.stringify(config) });
    await loadSchool();
    toast.success('Settings saved successfully!');
  };

  const generateQRCodes = async (studentsList: Student[]) => {
    const codes: Record<number, string> = {};
    for (const student of studentsList) {
      try {
        codes[student.id] = await generateStudentQR(student.admission_number);
      } catch (e) {
        console.error('QR Gen failed for', student.id, e);
      }
    }
    setQrCodes(prev => ({ ...prev, ...codes }));
  };

  async function loadStudents() {
    try {
      const data = await api.students.list({ 
        classId: Number(classId), 
        sectionId: sectionId ? Number(sectionId) : null,
        status: 'active',
        academicYear
      });
      setStudents(data);
      if (data.length > 0) {
        setSelectedStudents(new Set([data[0].id]));
        generateQRCodes(data);
      } else {
        setSelectedStudents(new Set());
      }
    } catch (err) {
      console.error('Failed to load students:', err);
    }
  }

  useEffect(() => {
    async function init() {
      const [cls, sec] = await Promise.all([api.classes.list(), api.sections.list()]);
      setClasses(cls);
      setSections(sec);
      
      if (initialStudentId) {
        const student = await api.students.get(Number(initialStudentId));
        if (student) {
          setStudents([student]);
          setSelectedStudents(new Set([student.id]));
          generateQRCodes([student]);
        }
      }
    }
    init();
  }, [initialStudentId]);

  useEffect(() => {
    if (!initialStudentId && classId) {
      loadStudents();
    }
  }, [classId, sectionId, academicYear]);

  const toggleSelectAll = () => {
    if (selectedStudents.size === students.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(students.map(s => s.id)));
    }
  };

  const toggleSelect = (id: number) => {
    const next = new Set(selectedStudents);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedStudents(next);
  };

  const getTemplateComponent = () => {
    switch (config.templateId) {
      case 'modern': return ModernTemplate;
      case 'classic': return ClassicTemplate;
      case 'cbse': return CBSETemplate;
      case 'premium': return PremiumTemplate;
      case 'minimal': return MinimalTemplate;
      default: return ModernTemplate;
    }
  };

  const TemplateComponent = getTemplateComponent();

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    if (selectedStudents.size === 0) return;
    setIsExporting(true);
    const toastId = toast.loading('Generating PDF...');
    
    try {
      const element = document.getElementById('print-container');
      if (!element) throw new Error('Could not find print container');
      
      const opt = {
        margin: 10,
        filename: `ID_Cards_Class_${classId}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: (config.orientation === 'landscape' ? 'landscape' : 'portrait') as 'landscape' | 'portrait' }
      };
      
      await html2pdf().from(element).set(opt).save();
      toast.success('PDF exported successfully', { id: toastId });
    } catch (err: any) {
      console.error('PDF export failed:', err);
      toast.error(`Failed to export PDF: ${err.message || 'Unknown error'}`, { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  const exportSingleImage = async (format: 'png' | 'jpeg') => {
    if (selectedStudents.size === 0) return;
    setIsExporting(true);
    const toastId = toast.loading(`Generating ${format.toUpperCase()} images...`);
    
    try {
      const zip = new JSZip();
      let count = 0;
      
      for (const studentId of Array.from(selectedStudents)) {
        const student = students.find(s => s.id === studentId);
        if (!student) continue;

        if (cardSide === 'front' || cardSide === 'both') {
          const frontEl = document.getElementById(`card-front-${studentId}`);
          if (frontEl) {
            const canvas = await html2canvas(frontEl, { scale: 3, useCORS: true, logging: false });
            if (selectedStudents.size === 1) {
              const dataUrl = canvas.toDataURL(`image/${format}`, 1.0);
              saveAs(dataUrl, `${student.admission_number}_Front.${format}`);
              count++;
            } else {
              const data = canvas.toDataURL(`image/${format}`, 1.0).split(',')[1];
              zip.file(`${student.admission_number}_Front.${format}`, data, { base64: true });
              count++;
            }
          }
        }
        
        if (cardSide === 'back' || cardSide === 'both') {
          const backEl = document.getElementById(`card-back-${studentId}`);
          if (backEl) {
            const canvas = await html2canvas(backEl, { scale: 3, useCORS: true, logging: false });
            if (selectedStudents.size === 1) {
              const dataUrl = canvas.toDataURL(`image/${format}`, 1.0);
              saveAs(dataUrl, `${student.admission_number}_Back.${format}`);
              count++;
            } else {
              const data = canvas.toDataURL(`image/${format}`, 1.0).split(',')[1];
              zip.file(`${student.admission_number}_Back.${format}`, data, { base64: true });
              count++;
            }
          }
        }
      }
      
      if (selectedStudents.size > 1 && count > 0) {
        const blob = await zip.generateAsync({ type: 'blob' });
        saveAs(blob, `ID_Cards_${format.toUpperCase()}.zip`);
      }
      
      if (count > 0) {
        toast.success(`${format.toUpperCase()} exported successfully`, { id: toastId });
      } else {
        throw new Error('No images could be generated');
      }
    } catch (err: any) {
      console.error('Image export failed:', err);
      toast.error(`Failed to export ${format.toUpperCase()}: ${err.message || 'Unknown error'}`, { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportImages = async () => {
    return exportSingleImage('jpeg'); // Default bulk ZIP behavior
  };

  // replaced above

  if (!school) return <div>Loading...</div>;

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-slate-900 overflow-hidden text-gray-900 dark:text-gray-100">
      {/* Top Toolbar */}
      <div className="flex-none bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4 z-30 shadow-sm relative">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg">
            <UserSquare size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">ID Card Generator</h1>
            <p className="text-gray-500 dark:text-slate-400 text-sm">Design and print student ID cards</p>
          </div>
        </div>
        
        <div className="flex gap-3 items-center">
          <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
            {(['front', 'back', 'both'] as const).map(side => (
              <button
                key={side}
                onClick={() => setCardSide(side)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${
                  cardSide === side 
                    ? 'bg-blue-600 text-white dark:bg-blue-600 dark:text-white shadow' 
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                {side}
              </button>
            ))}
          </div>

          <Button 
            variant="outline" 
            onClick={() => setShowDesigner(!showDesigner)}
            className={`border-gray-300 dark:border-slate-600 ${showDesigner ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
          >
            <SlidersHorizontal size={18} className="mr-2" />
            Designer {showDesigner ? 'On' : 'Off'}
          </Button>
          
          <Button onClick={handlePrint} disabled={selectedStudents.size === 0} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Printer size={18} className="mr-2" /> Print ({selectedStudents.size})
          </Button>
          
          <div className="relative group">
            <Button variant="outline" disabled={selectedStudents.size === 0 || isExporting} className="border-gray-300 dark:border-slate-600">
              {isExporting ? <RefreshCw size={18} className="mr-2 animate-spin" /> : <Download size={18} className="mr-2" />}
              Export <ChevronDown size={14} className="ml-1" />
            </Button>
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 overflow-hidden">
              <button onClick={() => exportSingleImage('png')} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm flex items-center border-b border-gray-100 dark:border-slate-700">
                <LayoutTemplate size={16} className="mr-2 text-blue-500" /> Export as PNG
              </button>
              <button onClick={() => exportSingleImage('jpeg')} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm flex items-center border-b border-gray-100 dark:border-slate-700">
                <LayoutTemplate size={16} className="mr-2 text-emerald-500" /> Export as JPEG
              </button>
              <button onClick={handleExportPDF} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm flex items-center border-b border-gray-100 dark:border-slate-700">
                <FileText size={16} className="mr-2 text-red-500" /> Export as PDF
              </button>
              <button onClick={handleExportImages} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm flex items-center">
                <Download size={16} className="mr-2 text-purple-500" /> Bulk ZIP Export
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Data Selection */}
        <div className="w-72 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 flex flex-col z-0">
          <div className="p-4 border-b border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50">
            <h3 className="font-bold text-gray-800 dark:text-white mb-3">1. Select Students</h3>
            <div className="space-y-3">
              <Select
                value={classId}
                onChange={e => { setClassId(e.target.value ? Number(e.target.value) : ''); setSectionId(''); }}
                className="bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700"
              >
                <option value="">Select Class...</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              
              <Select
                value={sectionId}
                onChange={e => setSectionId(e.target.value ? Number(e.target.value) : '')}
                disabled={!classId}
                className="bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700"
              >
                <option value="">All Sections</option>
                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-2">
            {classId ? (
              students.length > 0 ? (
                <div className="space-y-1">
                  <label className="flex items-center p-2 hover:bg-gray-50 dark:hover:bg-slate-700 rounded cursor-pointer">
                    <input type="checkbox" className="rounded text-blue-600 mr-3 border-gray-300" 
                      checked={selectedStudents.size === students.length}
                      onChange={toggleSelectAll} 
                    />
                    <span className="font-semibold text-sm">Select All ({students.length})</span>
                  </label>
                  <div className="h-px bg-gray-100 dark:bg-slate-700 my-1 mx-2" />
                  {students.map(s => (
                    <label key={s.id} className="flex items-center p-2 hover:bg-gray-50 dark:hover:bg-slate-700 rounded cursor-pointer transition-colors">
                      <input type="checkbox" className="rounded text-blue-600 mr-3 border-gray-300"
                        checked={selectedStudents.has(s.id)}
                        onChange={() => toggleSelect(s.id)}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{s.name}</p>
                        <p className="text-xs text-gray-500 truncate">{s.admission_number}</p>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-gray-500 py-8">No students found.</p>
              )
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 p-6 text-center">
                <Users size={32} className="mb-2 opacity-50" />
                <p className="text-sm">Select a class to load students</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Content - Preview/Print Area */}
        <div className="flex-1 overflow-y-auto bg-gray-100/50 dark:bg-slate-900/50 p-6 sm:p-8">
          <div id="print-container" className="print:m-0 print:p-0 max-w-5xl mx-auto flex flex-wrap gap-6 justify-center items-start pb-20">
            {students.filter(s => selectedStudents.has(s.id)).map(student => (
              <React.Fragment key={student.id}>
                {(cardSide === 'front' || cardSide === 'both') && (
                  <div id={`card-front-${student.id}`} className="print:break-inside-avoid shadow-lg rounded-xl overflow-hidden">
                    <TemplateComponent
                      student={student}
                      school={school}
                      config={config}
                      qrCodeUrl={qrCodes[student.id]}
                      side="front"
                    />
                  </div>
                )}
                {(cardSide === 'back' || cardSide === 'both') && (
                  <div id={`card-back-${student.id}`} className="print:break-inside-avoid shadow-lg rounded-xl overflow-hidden">
                    <TemplateComponent
                      student={student}
                      school={school}
                      config={config}
                      qrCodeUrl={qrCodes[student.id]}
                      side="back"
                    />
                  </div>
                )}
              </React.Fragment>
            ))}
            
            {selectedStudents.size === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400 w-full">
                <LayoutTemplate size={48} className="mb-4 opacity-20" />
                <p className="text-lg font-medium text-gray-500">No students selected</p>
                <p className="text-sm mt-1">Select students from the left panel to preview their ID cards.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Designer Panel */}
        {showDesigner && (
          <div className="w-80 bg-white dark:bg-slate-800 border-l border-gray-200 dark:border-slate-700 flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.05)]">
            <div className="p-4 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50 dark:bg-slate-900/50">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal size={16} /> Card Designer
                </h3>
              </div>
              <Button size="sm" onClick={saveSettings} className="bg-blue-600 hover:bg-blue-700 text-white h-8 text-xs px-3">
                <Save size={14} className="mr-1.5" /> Save
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">

              {/* Preset Actions row */}
              <div className="flex gap-2">
                <button
                  onClick={undo}
                  disabled={history.length === 0}
                  title="Undo last change"
                  className="flex-1 py-1.5 text-xs bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
                >
                  <Undo2 size={12} /> Undo
                </button>
                <button
                  onClick={resetConfig}
                  title="Reset all settings to defaults"
                  className="flex-1 py-1.5 text-xs bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors flex items-center justify-center gap-1"
                >
                  <RotateCcw size={12} /> Reset
                </button>
                <button
                  onClick={() => {
                    const name = prompt('Name this preset (e.g. Blue CBSE Theme):');
                    if (!name) return;
                    const preset = { id: Date.now().toString(), name, config: { ...config } };
                    const presets = [...(config.savedPresets || []), preset];
                    updateConfig({ savedPresets: presets });
                  }}
                  title="Save current settings as a preset"
                  className="flex-1 py-1.5 text-xs bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-200 dark:border-blue-500/30 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors flex items-center justify-center gap-1"
                >
                  <BookmarkPlus size={12} /> Save
                </button>
              </div>

              {/* Saved Presets */}
              {(config.savedPresets || []).length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Saved Presets</label>
                  <div className="space-y-1">
                    {(config.savedPresets || []).map(preset => (
                      <div key={preset.id} className="flex items-center gap-2">
                        <button
                          onClick={() => updateConfig({ ...preset.config, savedPresets: config.savedPresets })}
                          className="flex-1 text-left text-xs px-2 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-gray-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors truncate"
                        >
                          {preset.name}
                        </button>
                        <button
                          onClick={() => {
                            const presets = (config.savedPresets || []).filter(p => p.id !== preset.id);
                            updateConfig({ savedPresets: presets });
                          }}
                          className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Template & Layout</label>
                <div>
                  <Select
                    value={config.templateId}
                    onChange={e => updateConfig({ templateId: e.target.value as any })}
                    className="w-full text-sm bg-gray-50 dark:bg-slate-900 border-gray-200 dark:border-slate-700"
                  >
                    <option value="modern">Modern Design</option>
                    <option value="classic">Classic Design</option>
                    <option value="cbse">CBSE Format</option>
                    <option value="premium">Premium Format</option>
                    <option value="minimal">Minimal Format</option>
                  </Select>
                </div>
                
                <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
                  {(['portrait', 'landscape'] as const).map(ori => (
                    <button
                      key={ori}
                      onClick={() => updateConfig({ orientation: ori })}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                        config.orientation === ori 
                          ? 'bg-white dark:bg-slate-700 shadow text-gray-900 dark:text-white' 
                          : 'text-gray-500 dark:text-slate-400'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Theme */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Color Theme</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'headerBgColor', label: 'Header BG' },
                    { key: 'headerTextColor', label: 'Header Text' },
                    { key: 'primaryColor', label: 'Primary' },
                    { key: 'accentColor', label: 'Accent' },
                    { key: 'cardBgColor', label: 'Card BG' },
                    { key: 'textColor', label: 'Text Color' },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center justify-between text-xs text-gray-600 dark:text-slate-400">
                      <span>{label}</span>
                      <input
                        type="color"
                        value={config[key as keyof IDCardConfig] as string || '#000000'}
                        onChange={e => updateConfig({ [key]: e.target.value })}
                        className="w-8 h-6 rounded cursor-pointer border border-gray-200 dark:border-slate-700 p-0"
                      />
                    </label>
                  ))}
                </div>
                {/* Quick color presets */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { name: 'Blue', header: '#2563eb', primary: '#1e40af', accent: '#3b82f6' },
                    { name: 'Green', header: '#16a34a', primary: '#15803d', accent: '#22c55e' },
                    { name: 'Red', header: '#dc2626', primary: '#b91c1c', accent: '#ef4444' },
                    { name: 'Purple', header: '#7c3aed', primary: '#6d28d9', accent: '#8b5cf6' },
                    { name: 'Dark', header: '#1e293b', primary: '#0f172a', accent: '#38bdf8' },
                    { name: 'Teal', header: '#0d9488', primary: '#0f766e', accent: '#14b8a6' },
                  ].map(preset => (
                    <button
                      key={preset.name}
                      title={preset.name}
                      onClick={() => updateConfig({ headerBgColor: preset.header, primaryColor: preset.primary, accentColor: preset.accent })}
                      className="w-5 h-5 rounded-full border-2 border-white dark:border-slate-700 shadow-sm hover:scale-110 transition-transform"
                      style={{ backgroundColor: preset.header }}
                    />
                  ))}
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Typography</label>
                <div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">Font Family</p>
                  <select
                    value={config.fontFamily || 'Inter'}
                    onChange={e => updateConfig({ fontFamily: e.target.value as any })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2 py-1.5"
                  >
                    {['Inter', 'Poppins', 'Montserrat', 'Roboto', 'Open Sans', 'Lato'].map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'schoolNameSize', label: 'School Name' },
                    { key: 'studentNameSize', label: 'Student Name' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 mb-1">{label}</p>
                      <select
                        value={config[key as keyof IDCardConfig] as string || 'sm'}
                        onChange={e => updateConfig({ [key]: e.target.value as any })}
                        className="w-full border border-gray-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2 py-1.5"
                      >
                        {[['xs', 'XSmall'], ['sm', 'Small'], ['base', 'Medium'], ['lg', 'Large'], ['xl', 'XLarge']].map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Asset Sizes */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Asset Sizes</label>
                <div className="space-y-2">
                  {[
                    { key: 'logoSize', label: 'Logo Size', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['xl', 'XLarge']] },
                    { key: 'photoSize', label: 'Photo Size', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['xl', 'XLarge']] },
                    { key: 'signatureSize', label: 'Signature', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
                    { key: 'sealSize', label: 'Seal Size', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
                    { key: 'qrSize', label: 'QR Code', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
                  ].map(({ key, label, options }) => (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-xs text-gray-600 dark:text-slate-400">{label}</span>
                      <div className="flex gap-0.5">
                        {options.map(([v, l]) => (
                          <button
                            key={v}
                            onClick={() => updateConfig({ [key]: v as any })}
                            className={`px-2 py-0.5 text-[10px] rounded font-medium transition-colors border ${
                              (config[key as keyof IDCardConfig] as string) === v
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {l.slice(0, 1)}{v === 'xl' ? 'L' : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contrast & Readability */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Contrast</label>
                <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
                  {(['low', 'medium', 'high'] as const).map(c => (
                    <button
                      key={c}
                      onClick={() => updateConfig({ contrast: c })}
                      className={`flex-1 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                        config.contrast === c
                          ? 'bg-blue-600 text-white dark:bg-blue-600 dark:text-white shadow-sm'
                          : 'text-gray-600 dark:text-slate-400'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {[
                  { key: 'showTextShadow', label: 'Text Shadow' },
                  { key: 'showCardBorder', label: 'Card Border' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs text-gray-600 dark:text-slate-400">{label}</span>
                    <div
                      className={`w-9 h-5 rounded-full p-1 transition-colors border flex items-center ${
                        config[key as keyof IDCardConfig]
                          ? 'bg-blue-600 border-blue-600'
                          : 'bg-gray-200 border-gray-300 dark:bg-slate-700 dark:border-slate-600'
                      }`}
                      onClick={() => updateConfig({ [key]: !config[key as keyof IDCardConfig] })}
                    >
                      <div className={`bg-white w-3 h-3 rounded-full shadow transform transition-transform ${
                        config[key as keyof IDCardConfig] ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </div>
                  </label>
                ))}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-600 dark:text-slate-400">BG Opacity</span>
                    <span className="text-xs font-medium text-gray-700 dark:text-slate-300">{config.cardBgOpacity ?? 100}%</span>
                  </div>
                  <input
                    type="range" min={20} max={100} step={5}
                    value={config.cardBgOpacity ?? 100}
                    onChange={e => updateConfig({ cardBgOpacity: Number(e.target.value) })}
                    className="w-full h-1.5 rounded-full accent-blue-600"
                  />
                </div>
              </div>

              {/* Visibility Controls */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Show / Hide Fields</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'showLogo', label: 'School Logo' },
                    { key: 'showPhoto', label: 'Student Photo' },
                    { key: 'showAdmNo', label: 'Admission No' },
                    { key: 'showAcademicYear', label: 'Academic Year' },
                    { key: 'showBloodGroup', label: 'Blood Group' },
                    { key: 'showParentNumber', label: 'Parent No.' },
                    { key: 'showAddress', label: 'Address' },
                    { key: 'showQRCode', label: 'QR Code' },
                    { key: 'showSignature', label: 'Signature' },
                    { key: 'showSeal', label: 'School Seal' },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config[key as keyof IDCardConfig] as boolean}
                        onChange={e => updateConfig({ [key]: e.target.checked })}
                        className="rounded border-gray-300 text-blue-600"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Watermark */}
              <div className="space-y-3 border-t border-gray-100 dark:border-slate-700 pt-4">
                <label className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Watermark</span>
                  <div
                    className={`w-9 h-5 rounded-full p-1 transition-colors border flex items-center cursor-pointer ${
                      config.watermarkEnabled
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-gray-200 border-gray-300 dark:bg-slate-700 dark:border-slate-600'
                    }`}
                    onClick={() => updateConfig({ watermarkEnabled: !config.watermarkEnabled })}
                  >
                    <div className={`bg-white w-3 h-3 rounded-full shadow transform transition-transform ${
                      config.watermarkEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </div>
                </label>

                {config.watermarkEnabled && (
                  <div className="space-y-4 pt-2">
                    <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
                      {(['none', 'text', 'image'] as const).map(t => (
                        <button
                          key={t}
                          onClick={() => updateConfig({ watermarkType: t })}
                          className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                            config.watermarkType === t
                              ? 'bg-white dark:bg-slate-700 shadow text-gray-900 dark:text-white'
                              : 'text-gray-500 dark:text-slate-400'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    {config.watermarkType === 'text' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={config.watermarkText}
                          onChange={e => updateConfig({ watermarkText: e.target.value })}
                          placeholder="e.g. COPY, SCHOOL NAME"
                          className="w-full border border-gray-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-3 py-2"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {['COPY', 'OFFICIAL', 'SCHOOL ID', 'VALID 2025-26'].map(preset => (
                            <button
                              key={preset}
                              onClick={() => updateConfig({ watermarkText: preset })}
                              className="text-[10px] px-2 py-1 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 rounded border border-gray-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-500/20 transition-colors"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {config.watermarkType === 'image' && (
                      <select
                        value={config.watermarkImageSource}
                        onChange={e => updateConfig({ watermarkImageSource: e.target.value as any })}
                        className="w-full border border-gray-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-3 py-2"
                      >
                        <option value="none">Select source...</option>
                        <option value="logo">School Logo</option>
                        <option value="seal">School Seal</option>
                      </select>
                    )}

                    {config.watermarkType !== 'none' && (
                      <>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-xs text-gray-500 dark:text-slate-400">Opacity</span>
                            <span className="text-xs font-medium text-gray-700 dark:text-slate-300">{config.watermarkOpacity}%</span>
                          </div>
                          <input type="range" min={5} max={50} step={5}
                            value={config.watermarkOpacity}
                            onChange={e => updateConfig({ watermarkOpacity: Number(e.target.value) })}
                            className="w-full h-1.5 rounded-full accent-blue-600"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-xs text-gray-500 dark:text-slate-400">Rotation</span>
                            <span className="text-xs font-medium text-gray-700 dark:text-slate-300">{config.watermarkRotation}°</span>
                          </div>
                          <input type="range" min={-90} max={90} step={15}
                            value={config.watermarkRotation}
                            onChange={e => updateConfig({ watermarkRotation: Number(e.target.value) })}
                            className="w-full h-1.5 rounded-full accent-blue-600"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500 dark:text-slate-400 mb-1.5">Position</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              ['top-left', '↖'], ['top-right', '↗'],
                              ['center', '·'],
                              ['bottom-left', '↙'], ['bottom-right', '↘'],
                            ].map(([pos, arrow], idx) => (
                              <button
                                key={idx}
                                onClick={() => updateConfig({ watermarkPosition: pos as any })}
                                className={`py-1 text-sm rounded transition-colors border ${
                                  config.watermarkPosition === pos
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'
                                }`}
                              >
                                {arrow}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
                          {(['behind', 'above'] as const).map(l => (
                            <button
                              key={l}
                              onClick={() => updateConfig({ watermarkLayer: l })}
                              className={`flex-1 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                                config.watermarkLayer === l
                                  ? 'bg-white dark:bg-slate-700 shadow text-gray-900 dark:text-white'
                                  : 'text-gray-500 dark:text-slate-400'
                              }`}
                            >
                              {l === 'behind' ? 'Behind' : 'On Top'}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Footer Info */}
      <div className="h-10 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between px-6 text-xs text-gray-500 dark:text-slate-400 relative z-10 shrink-0">
        <div>Academic Year: {academicYear}</div>
        <div>Selected: {selectedStudents.size} of {students.length} students</div>
      </div>
    </div>
  );
}

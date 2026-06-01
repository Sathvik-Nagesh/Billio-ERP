import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import { Button } from '@/components/ui';
import { Upload, Download, AlertCircle, CheckCircle2, X, FileSpreadsheet, ChevronRight, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';

export type ImportType = 'students' | 'classes' | 'sections' | 'fee_structures';

interface ImportWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: ImportType;
  onSuccess: () => void;
}

export default function ImportWizardModal({ isOpen, onClose, type, onSuccess }: ImportWizardModalProps) {
  const { academicYear } = useAppStore();
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<{ row: number; error: string }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSummary, setImportSummary] = useState({ success: 0, failed: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const templates = {
    students: ['Admission Number', 'Student Name', 'Parent Name', 'Mobile Number', 'Class', 'Section'],
    classes: ['Class Name', 'Sort Order'],
    sections: ['Section Name', 'Sort Order'],
    fee_structures: ['Class Name', 'Fee Category', 'Amount']
  };

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([templates[type]]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `${type}_import_template.xlsx`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;
    setFile(uploadedFile);
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        setParsedData(data);
        validateData(data);
        setStep(3); // Go to Validation step
      } catch (err) {
        toast.error('Invalid Excel file format.');
      }
    };
    reader.readAsBinaryString(uploadedFile);
  };

  const validateData = async (data: any[]) => {
    const errors: { row: number; error: string }[] = [];
    
    if (type === 'students') {
      const existingStudents = await api.students.list({ academicYear });
      const classes = await api.classes.list();
      const sections = await api.sections.list();
      
      data.forEach((row, index) => {
        if (!row['Student Name']) errors.push({ row: index + 2, error: 'Student Name is required' });
        if (!row['Admission Number']) errors.push({ row: index + 2, error: 'Admission Number is required' });
        if (existingStudents.some(s => s.admission_number === String(row['Admission Number']))) {
          errors.push({ row: index + 2, error: 'Duplicate Admission Number' });
        }
        if (row['Class'] && !classes.find(c => c.name.toLowerCase() === String(row['Class']).toLowerCase())) {
          errors.push({ row: index + 2, error: `Class '${row['Class']}' not found in database` });
        }
      });
    } else if (type === 'classes' || type === 'sections') {
      const field = type === 'classes' ? 'Class Name' : 'Section Name';
      data.forEach((row, index) => {
        if (!row[field]) errors.push({ row: index + 2, error: `${field} is required` });
      });
    }

    setValidationErrors(errors);
  };

  const handleImport = async () => {
    setIsProcessing(true);
    let successCount = 0;
    let failCount = 0;

    try {
      if (type === 'students') {
        const classes = await api.classes.list();
        const sections = await api.sections.list();
        
        for (const row of parsedData) {
          try {
            const classObj = classes.find(c => c.name.toLowerCase() === String(row['Class'] || '').toLowerCase());
            const sectionObj = sections.find(s => s.name.toLowerCase() === String(row['Section'] || '').toLowerCase());

            await api.students.create({
              name: row['Student Name'],
              admission_number: String(row['Admission Number']),
              class_id: classObj?.id || null,
              section_id: sectionObj?.id || null,
              academic_year: academicYear,
              parent_name: row['Parent Name'] || '',
              parent_mobile: row['Mobile Number'] ? String(row['Mobile Number']) : '',
              status: 'active',
              roll_number: '',
              parent_whatsapp: '',
              parent_email: '',
              address: '',
              date_of_birth: '',
              gender: '',
              blood_group: '',
              secondary_contact: '',
              transport_required: 0,
              hostel_required: 0,
              photo: null,
              concession_amount: 0,
              concession_reason: ''
            });
            successCount++;
          } catch (e) {
            failCount++;
          }
        }
      } else if (type === 'classes') {
        for (const row of parsedData) {
          try {
            await api.classes.add(String(row['Class Name']));
            successCount++;
          } catch(e) { failCount++; }
        }
      } else if (type === 'sections') {
        for (const row of parsedData) {
          try {
            await api.sections.add(String(row['Section Name']));
            successCount++;
          } catch(e) { failCount++; }
        }
      }

      setImportSummary({ success: successCount, failed: failCount });
      setStep(4);
      onSuccess();
    } catch (err) {
      toast.error('A critical error occurred during import.');
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setStep(1);
    setFile(null);
    setParsedData([]);
    setValidationErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Upload size={20} className="text-blue-600" />
            Import {type.charAt(0).toUpperCase() + type.slice(1)}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto">
          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="space-y-6 text-center">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-900/50 flex flex-col items-center">
                <FileSpreadsheet size={40} className="text-blue-600 mb-2" />
                <h3 className="font-semibold text-blue-900 dark:text-blue-300">Download Template</h3>
                <p className="text-sm text-blue-700/80 dark:text-blue-400 mt-1 mb-4">Please format your data exactly according to our Excel template.</p>
                <Button onClick={handleDownloadTemplate} variant="outline" className="bg-white">
                  <Download size={16} className="mr-2" /> Download Template
                </Button>
              </div>

              <div className="border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl p-8 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                <Upload size={32} className="text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold mb-1">Upload Data File</h3>
                <p className="text-sm text-gray-500 mb-4">Select the filled .xlsx file to begin import.</p>
                <input type="file" accept=".xlsx,.xls,.csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                <Button onClick={() => fileInputRef.current?.click()}>
                  Browse Files
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Validation (Skipped 2 for simplicity) */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="font-bold text-lg">Data Validation</h3>
                  <p className="text-sm text-gray-500">Found {parsedData.length} records to import.</p>
                </div>
                {validationErrors.length > 0 && (
                  <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">
                    {validationErrors.length} Errors Found
                  </span>
                )}
              </div>

              {validationErrors.length > 0 ? (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-bold mb-3">
                    <AlertCircle size={18} /> Please fix these errors in your Excel file and upload again.
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {validationErrors.map((err, i) => (
                      <div key={i} className="text-sm text-red-600 dark:text-red-300 bg-white dark:bg-slate-950 p-2 rounded border border-red-100 dark:border-red-900/50">
                        <span className="font-semibold w-16 inline-block">Row {err.row}:</span> {err.error}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-6 text-center">
                  <CheckCircle2 size={40} className="text-emerald-500 mx-auto mb-3" />
                  <h3 className="text-emerald-800 dark:text-emerald-400 font-bold text-lg">Validation Successful!</h3>
                  <p className="text-emerald-600 dark:text-emerald-500 text-sm mt-1">All {parsedData.length} records are valid and ready to be imported.</p>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Summary */}
          {step === 4 && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={40} className="text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Import Complete</h3>
              
              <div className="flex justify-center gap-6 mt-6">
                <div className="text-center p-4 bg-gray-50 dark:bg-slate-800 rounded-xl min-w-[120px]">
                  <p className="text-3xl font-bold text-green-600">{importSummary.success}</p>
                  <p className="text-sm text-gray-500 font-medium">Successfully Added</p>
                </div>
                {importSummary.failed > 0 && (
                  <div className="text-center p-4 bg-gray-50 dark:bg-slate-800 rounded-xl min-w-[120px]">
                    <p className="text-3xl font-bold text-red-600">{importSummary.failed}</p>
                    <p className="text-sm text-gray-500 font-medium">Failed</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex justify-between bg-gray-50 dark:bg-slate-900/50 rounded-b-2xl">
          {step === 3 && (
            <>
              <Button variant="outline" onClick={reset}>
                <ChevronLeft size={16} className="mr-1" /> Start Over
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={validationErrors.length > 0 || isProcessing}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isProcessing ? 'Importing...' : 'Confirm & Import'} <ChevronRight size={16} className="ml-1" />
              </Button>
            </>
          )}
          {step === 4 && (
            <Button onClick={onClose} className="w-full bg-blue-600 hover:bg-blue-700">
              Done
            </Button>
          )}
          {step === 1 && (
            <Button variant="outline" onClick={onClose} className="w-full">
              Cancel
            </Button>
          )}
        </div>

      </div>
    </div>
  );
}

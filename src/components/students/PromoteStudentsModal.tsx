import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { Student, Class, Section } from '@/types';
import { Button, Select } from '@/components/ui';
import { X, ArrowRight, UserCheck, UserMinus, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/useAppStore';

interface PromoteStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PromoteStudentsModal({ isOpen, onClose, onSuccess }: PromoteStudentsModalProps) {
  const { academicYear } = useAppStore();
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  
  const [fromClassId, setFromClassId] = useState<number | ''>('');
  const [fromSectionId, setFromSectionId] = useState<number | ''>('');
  const [toClassId, setToClassId] = useState<number | ''>('');
  const [toSectionId, setToSectionId] = useState<number | ''>('');
  
  const [students, setStudents] = useState<Student[]>([]);
  const [studentActions, setStudentActions] = useState<Record<number, 'promote' | 'hold' | 'alumni'>>({});
  
  const [isProcessing, setIsProcessing] = useState(false);

  const reset = () => {
    setFromClassId('');
    setFromSectionId('');
    setToClassId('');
    setToSectionId('');
    setStudents([]);
    setStudentActions({});
  };

  async function loadMetadata() {
    try {
      const [cls, sec] = await Promise.all([
        api.classes.list(),
        api.sections.list()
      ]);
      setClasses(cls);
      setSections(sec);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadStudents() {
    try {
      const data = await api.students.list({
        classId: Number(fromClassId) || undefined,
        sectionId: Number(fromSectionId) || undefined,
        status: 'active',
        academicYear
      });
      setStudents(data);
      
      const initialActions: Record<number, 'promote' | 'hold' | 'alumni'> = {};
      data.forEach(s => {
        initialActions[s.id] = 'promote';
      });
      setStudentActions(initialActions);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadMetadata();
    } else {
      reset();
    }
  }, [isOpen]);

  useEffect(() => {
    if (fromClassId) {
      loadStudents();
    } else {
      const t = setTimeout(() => setStudents([]), 0);
      return () => clearTimeout(t);
    }
  }, [fromClassId, fromSectionId]);

  const handleActionChange = (id: number, action: 'promote' | 'hold' | 'alumni') => {
    setStudentActions(prev => ({ ...prev, [id]: action }));
  };

  const handlePromote = async () => {
    if (!toClassId) {
      toast.error('Please select a destination class for promoted students.');
      return;
    }

    setIsProcessing(true);
    let successCount = 0;
    
    try {
      // Create next academic year string (e.g. 2025-26 -> 2026-27)
      // Wait, Billio doesn't explicitly mandate the next academic year format here, 
      // but usually promotion means moving to the next academic year.
      // If we just change the class_id and keep academic year same, it might be mid-year promotion.
      // For now, let's just update the class/section/status.
      // The user can update the global academic year later if they want.
      
      for (const student of students) {
        const action = studentActions[student.id];
        let updates: Partial<Student> = {};
        
        if (action === 'promote') {
          updates = {
            class_id: Number(toClassId),
            section_id: Number(toSectionId) || student.section_id,
            status: 'active'
          };
        } else if (action === 'hold') {
          updates = {
            status: 'active' // stay in same class
          };
        } else if (action === 'alumni') {
          updates = {
            status: 'alumni'
          };
        }
        
        await api.students.update(student.id, updates);
        successCount++;
      }
      
      toast.success(`Successfully processed ${successCount} students.`);
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('An error occurred during promotion.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Promote Students</h2>
            <p className="text-sm text-gray-500">Move students to the next class or mark as alumni.</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 shrink-0">
          <div className="flex flex-col md:flex-row items-center gap-6">
            
            {/* From Source */}
            <div className="flex-1 w-full bg-white dark:bg-slate-900 p-4 rounded-lg border border-gray-200 dark:border-slate-700 shadow-sm">
              <h3 className="text-sm font-semibold mb-3 flex items-center text-gray-700 dark:text-gray-300">
                <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mr-2 text-xs">1</span> 
                Source Class
              </h3>
              <div className="space-y-3">
                <Select value={fromClassId} onChange={(e) => setFromClassId(e.target.value ? Number(e.target.value) : '')} className="w-full">
                  <option value="">Select Class...</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Select value={fromSectionId} onChange={(e) => setFromSectionId(e.target.value ? Number(e.target.value) : '')} className="w-full">
                  <option value="">All Sections</option>
                  {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
            </div>

            <ArrowRight className="hidden md:block text-gray-400 shrink-0" size={32} />

            {/* To Destination */}
            <div className="flex-1 w-full bg-white dark:bg-slate-900 p-4 rounded-lg border border-blue-200 dark:border-blue-900 shadow-sm">
              <h3 className="text-sm font-semibold mb-3 flex items-center text-blue-700 dark:text-blue-400">
                <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 flex items-center justify-center mr-2 text-xs">2</span> 
                Destination Class
              </h3>
              <div className="space-y-3">
                <Select value={toClassId} onChange={(e) => setToClassId(e.target.value ? Number(e.target.value) : '')} className="w-full">
                  <option value="">Select Next Class...</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Select value={toSectionId} onChange={(e) => setToSectionId(e.target.value ? Number(e.target.value) : '')} className="w-full text-gray-500">
                  <option value="">Same as current section</option>
                  {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
            </div>

          </div>
        </div>

        {/* Students List */}
        <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-slate-900">
          {students.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>Select a source class to view students.</p>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">Students to Process ({students.length})</h3>
              </div>
              <div className="border border-gray-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student Name</th>
                      <th className="px-4 py-3 font-semibold">Adm No</th>
                      <th className="px-4 py-3 font-semibold">Current Sec</th>
                      <th className="px-4 py-3 font-semibold text-center w-64">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {students.map(student => (
                      <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{student.name}</td>
                        <td className="px-4 py-3 text-gray-500">{student.admission_number}</td>
                        <td className="px-4 py-3 text-gray-500">{student.section_name || '-'}</td>
                        <td className="px-4 py-3">
                          <div className="flex bg-gray-100 dark:bg-slate-800 rounded-lg p-1">
                            <button
                              onClick={() => handleActionChange(student.id, 'promote')}
                              className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-md text-xs font-medium transition-colors ${
                                studentActions[student.id] === 'promote' 
                                  ? 'bg-blue-600 text-white shadow-sm' 
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <UserCheck size={14} /> Promote
                            </button>
                            <button
                              onClick={() => handleActionChange(student.id, 'hold')}
                              className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-md text-xs font-medium transition-colors ${
                                studentActions[student.id] === 'hold' 
                                  ? 'bg-amber-500 text-white shadow-sm' 
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <UserMinus size={14} /> Hold
                            </button>
                            <button
                              onClick={() => handleActionChange(student.id, 'alumni')}
                              className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-md text-xs font-medium transition-colors ${
                                studentActions[student.id] === 'alumni' 
                                  ? 'bg-purple-600 text-white shadow-sm' 
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <GraduationCap size={14} /> Alumni
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900 flex justify-end gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>Cancel</Button>
          <Button 
            onClick={handlePromote} 
            disabled={students.length === 0 || !toClassId || isProcessing}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isProcessing ? 'Processing...' : 'Apply Promotion'}
          </Button>
        </div>

      </div>
    </div>
  );
}

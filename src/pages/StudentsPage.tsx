import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import type { Student, Class, Section, StudentStatus } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Input, Select, Badge } from '@/components/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import ConcessionBadge from '@/components/fee/ConcessionBadge';
import { exportStudentsToExcel } from '@/lib/utils/exportExcel';
import { 
  Plus, 
  Search, 
  Download, 
  Eye, 
  Edit, 
  Trash2,
  Filter,
  Upload,
  ArrowUpRight
} from 'lucide-react';
import ImportWizardModal from '@/components/shared/ImportWizardModal';
import PromoteStudentsModal from '@/components/students/PromoteStudentsModal';
import { useVirtualizer } from '@tanstack/react-virtual';
import { toast } from 'sonner';

export default function StudentsPage() {
  const navigate = useNavigate();
  const { academicYear } = useAppStore();
  
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isImportWizardOpen, setIsImportWizardOpen] = useState(false);
  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState<number | null>(null);
  const [sectionId, setSectionId] = useState<number | null>(null);
  const [status, setStatus] = useState<StudentStatus | 'all'>('active');

  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
    loadMetadata();
  }, []);

  useEffect(() => {
    loadStudents();
  }, [academicYear, search, classId, sectionId, status]);

  async function loadStudents() {
    setIsLoading(true);
    try {
      const data = await api.students.list({
        search,
        classId,
        sectionId,
        status,
        academicYear
      });
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(id: number, name: string) {
    if (confirm(`Are you sure you want to delete ${name}? This will also delete their fee history.`)) {
      try {
        await api.students.delete(id);
        loadStudents();
      } catch (err) {
        console.error(err);
        toast.error('Failed to delete student.');
      }
    }
  }

  function handleExport() {
    exportStudentsToExcel(students);
  }

  const virtualizer = useVirtualizer({
    count: students.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 76, // Approximate height of each row in px
    overscan: 10,
  });

  return (
    <div className="p-6 w-full h-full flex flex-col animate-in fade-in duration-300 overflow-hidden">
      
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Students Directory</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Manage student profiles, admissions, and records.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => setIsImportWizardOpen(true)} className="flex-1 sm:flex-none">
            <Upload size={16} className="mr-2 hidden sm:inline" /> Import
          </Button>
          <Button variant="outline" onClick={handleExport} className="flex-1 sm:flex-none">
            <Download size={16} className="mr-2 hidden sm:inline" /> Export
          </Button>
          <Button variant="outline" onClick={() => setIsPromoteModalOpen(true)} className="flex-1 sm:flex-none text-blue-600 border-blue-200 hover:bg-blue-50 dark:border-blue-900/50 dark:hover:bg-blue-900/20">
            <ArrowUpRight size={16} className="mr-2 hidden sm:inline" /> Promote
          </Button>
          <Button onClick={() => navigate('/students/new')} className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700">
            <Plus size={16} className="mr-2 hidden sm:inline" /> Add Student
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm shrink-0">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, admission no, parent name..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-transparent text-gray-900 dark:text-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0">
            <select
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 min-w-[120px] cursor-pointer"
              value={classId || ''}
              onChange={(e) => setClassId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 min-w-[120px] cursor-pointer"
              value={sectionId || ''}
              onChange={(e) => setSectionId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">All Sections</option>
              {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 min-w-[120px] cursor-pointer"
              value={status}
              onChange={(e) => setStatus(e.target.value as StudentStatus | 'all')}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="alumni">Alumni</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Area (Virtualized) */}
      <div className="mt-6 flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden min-h-0">
        
        {/* Fixed Header */}
        <div className="w-full text-sm text-left bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 shrink-0">
          <div className="flex px-6 py-4">
            <div className="w-[35%] font-semibold text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider">Student</div>
            <div className="w-[20%] font-semibold text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider">Class/Section</div>
            <div className="w-[20%] font-semibold text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider">Parent Contact</div>
            <div className="w-[10%] font-semibold text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider text-center">Status</div>
            <div className="w-[15%] font-semibold text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div 
          ref={parentRef} 
          className="flex-1 overflow-y-auto custom-scrollbar relative"
        >
          {isLoading ? (
            <div className="flex items-center justify-center h-full text-gray-500">Loading students...</div>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-slate-400">
              <Filter size={48} className="mb-4 opacity-20" />
              <p className="text-lg font-medium">No students found</p>
              <p className="text-sm mt-1">Try adjusting your search or filters.</p>
              <Button onClick={() => navigate('/students/new')} className="mt-4" variant="outline">
                Add New Student
              </Button>
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const student = students[virtualItem.index];
                return (
                  <div
                    key={virtualItem.key}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualItem.size}px`,
                      transform: `translateY(${virtualItem.start}px)`,
                    }}
                    className="flex items-center px-6 border-b border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <div className="w-[35%] flex items-center gap-4 pr-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0 overflow-hidden">
                        {student.photo ? (
                          <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-blue-600 dark:text-blue-400 font-bold uppercase">{student.name.charAt(0)}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-white cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 truncate" onClick={() => navigate(`/students/${student.id}`)}>
                          {student.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-500 dark:text-slate-400 font-medium truncate">Adm No: {student.admission_number}</span>
                          {student.concession_amount > 0 && (
                            <ConcessionBadge amount={student.concession_amount} size="sm" />
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="w-[20%] pr-4">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{student.class_name || 'N/A'}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{student.section_name || 'N/A'}</p>
                    </div>
                    
                    <div className="w-[20%] pr-4">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{student.parent_name || 'N/A'}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{student.parent_mobile || 'N/A'}</p>
                    </div>
                    
                    <div className="w-[10%] text-center pr-4">
                      <StatusBadge status={student.status} />
                    </div>
                    
                    <div className="w-[15%] flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => navigate(`/students/${student.id}`)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                        title="View Profile"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => navigate(`/students/edit/${student.id}`)}
                        className="p-2 text-gray-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-lg transition-colors"
                        title="Edit Student"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id, student.name)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        title="Delete Student"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-800 text-sm text-gray-500 dark:text-slate-400 shrink-0 bg-white dark:bg-slate-900">
          Showing {students.length} students
        </div>
      </div>
      
      <ImportWizardModal 
        isOpen={isImportWizardOpen} 
        onClose={() => setIsImportWizardOpen(false)} 
        type="students" 
        onSuccess={loadStudents} 
      />
      
      <PromoteStudentsModal 
        isOpen={isPromoteModalOpen}
        onClose={() => setIsPromoteModalOpen(false)}
        onSuccess={loadStudents}
      />
    </div>
  );
}

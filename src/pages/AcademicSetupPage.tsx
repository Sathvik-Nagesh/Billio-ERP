import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import type { Class, Section } from '@/types';
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { Plus, Trash2, Edit2, Check, X, Wand2, Upload, AlertCircle } from 'lucide-react';
import ImportWizardModal from '@/components/shared/ImportWizardModal';
import { toast } from 'sonner';

export default function AcademicSetupPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [newClassName, setNewClassName] = useState('');
  const [newSectionName, setNewSectionName] = useState('');

  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [editingSection, setEditingSection] = useState<Section | null>(null);

  const [isImportWizardOpen, setIsImportWizardOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [cls, sec] = await Promise.all([
        api.classes.list(),
        api.sections.list()
      ]);
      setClasses(cls);
      setSections(sec);
    } catch (err) {
      console.error('Failed to load academic setup', err);
    } finally {
      setIsLoading(false);
    }
  }

  // Classes
  async function handleAddClass() {
    if (!newClassName.trim()) return;
    try {
      await api.classes.add(newClassName.trim());
      setNewClassName('');
      loadData();
    } catch (err) {
      toast.error('Failed to add class. It might already exist.');
    }
  }

  async function handleUpdateClass() {
    if (!editingClass || !editingClass.name.trim()) return;
    try {
      await api.classes.update(editingClass.id, editingClass.name.trim());
      setEditingClass(null);
      loadData();
    } catch (err) {
      toast.error('Failed to update class.');
    }
  }

  async function handleDeleteClass(id: number) {
    if (confirm('Are you sure you want to delete this class? This will fail if students are enrolled in it.')) {
      try {
        await api.classes.delete(id);
        loadData();
      } catch (err) {
        toast.error('Failed to delete class. It may be in use by students or fee structures.');
      }
    }
  }

  // Sections
  async function handleAddSection() {
    if (!newSectionName.trim()) return;
    try {
      await api.sections.add(newSectionName.trim());
      setNewSectionName('');
      loadData();
    } catch (err) {
      toast.error('Failed to add section. It might already exist.');
    }
  }

  async function handleUpdateSection() {
    if (!editingSection || !editingSection.name.trim()) return;
    try {
      await api.sections.update(editingSection.id, editingSection.name.trim());
      setEditingSection(null);
      loadData();
    } catch (err) {
      toast.error('Failed to update section.');
    }
  }

  async function handleDeleteSection(id: number) {
    if (confirm('Are you sure you want to delete this section?')) {
      try {
        await api.sections.delete(id);
        loadData();
      } catch (err) {
        toast.error('Failed to delete section. It may be in use.');
      }
    }
  }

  // Setup Wizards
  async function handleQuickSetup(preset: 'standard' | 'cbse' | 'state') {
    const defaultClasses = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
    const defaultSections = ['A', 'B', 'C', 'D'];
    
    setIsLoading(true);
    try {
      for (const name of defaultClasses) {
        if (!classes.find(c => c.name.toLowerCase() === name.toLowerCase())) {
          await api.classes.add(name);
        }
      }
      for (const name of defaultSections) {
        if (!sections.find(s => s.name.toLowerCase() === name.toLowerCase())) {
          await api.sections.add(name);
        }
      }

      if (preset === 'cbse' || preset === 'state') {
        const feeHeads = ['Tuition Fee', 'Admission Fee', 'Exam Fee', 'Transport Fee', 'Library Fee', 'Computer Lab Fee', 'Misc Fee'];
        const existingCats = await api.feeCategories.list();
        for (const head of feeHeads) {
          if (!existingCats.find(c => c.name.toLowerCase() === head.toLowerCase())) {
            await api.feeCategories.create({ name: head, description: `Standard ${preset.toUpperCase()} ${head}`, is_active: 1 });
          }
        }
      }

      toast.success('School setup generated successfully!');
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate full setup. Some items may already exist.');
      loadData();
    }
  }

  return (
    <div className="p-6 w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">Academic Setup</h2>
          <p className="text-sm text-[var(--color-text-muted)]">Manage your school's classes, sections, and onboarding wizards.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Classes Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--color-border)] pb-3">
              <CardTitle>Classes Management</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsImportWizardOpen(true)} className="text-xs">
                  <Upload size={14} className="mr-1" /> Import Excel
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex gap-2">
                <Input 
                  placeholder="e.g. Class 1, Nursery, Year 1" 
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddClass()}
                />
                <Button onClick={handleAddClass} disabled={!newClassName.trim()}><Plus size={16} className="mr-1"/> Add Class</Button>
              </div>

              {isLoading ? (
                <div className="h-32 flex items-center justify-center text-[var(--color-text-muted)]">Loading classes...</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {classes.map(cls => (
                    <div key={cls.id} className="border border-[var(--color-border)] rounded-md p-2 flex items-center justify-between bg-[var(--color-surface-secondary)] group">
                      {editingClass?.id === cls.id ? (
                        <div className="flex items-center gap-1 w-full">
                          <Input 
                            className="h-7 text-xs px-2"
                            value={editingClass.name}
                            onChange={(e) => setEditingClass({...editingClass, name: e.target.value})}
                            onKeyDown={(e) => e.key === 'Enter' && handleUpdateClass()}
                            autoFocus
                          />
                          <button onClick={handleUpdateClass} className="text-green-600 p-1 hover:bg-green-50 rounded"><Check size={14} /></button>
                          <button onClick={() => setEditingClass(null)} className="text-red-500 p-1 hover:bg-red-50 rounded"><X size={14} /></button>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium">{cls.name}</span>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setEditingClass(cls)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteClass(cls.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {classes.length === 0 && (
                    <div className="col-span-full text-center py-4 text-[var(--color-text-muted)] text-sm border-2 border-dashed border-[var(--color-border)] rounded-lg">
                      No classes found. Add a class above or use a setup wizard.
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--color-border)] pb-3">
              <CardTitle>Sections Management</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex gap-2">
                <Input 
                  placeholder="e.g. A, B, C, Science" 
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSection()}
                />
                <Button onClick={handleAddSection} disabled={!newSectionName.trim()}><Plus size={16} className="mr-1"/> Add Section</Button>
              </div>

              {isLoading ? (
                <div className="h-20 flex items-center justify-center text-[var(--color-text-muted)]">Loading sections...</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {sections.map(sec => (
                    <div key={sec.id} className="border border-[var(--color-border)] rounded-md p-2 min-w-[100px] flex items-center justify-between bg-[var(--color-surface-secondary)] group">
                      {editingSection?.id === sec.id ? (
                        <div className="flex items-center gap-1">
                          <Input 
                            className="h-7 text-xs px-2 w-20"
                            value={editingSection.name}
                            onChange={(e) => setEditingSection({...editingSection, name: e.target.value})}
                            onKeyDown={(e) => e.key === 'Enter' && handleUpdateSection()}
                            autoFocus
                          />
                          <button onClick={handleUpdateSection} className="text-green-600 p-0.5"><Check size={14} /></button>
                          <button onClick={() => setEditingSection(null)} className="text-red-500 p-0.5"><X size={14} /></button>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium">{sec.name}</span>
                          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                            <button onClick={() => setEditingSection(sec)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteSection(sec.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {sections.length === 0 && (
                    <div className="w-full text-center py-4 text-[var(--color-text-muted)] text-sm border-2 border-dashed border-[var(--color-border)] rounded-lg">
                      No sections found.
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Wizards Column */}
        <div className="space-y-6">
          <Card className="border-blue-200 dark:border-blue-900 shadow-md">
            <CardHeader className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-900/50 pb-4">
              <CardTitle className="text-blue-800 dark:text-blue-300 flex items-center gap-2">
                <Wand2 size={18} /> Quick Setup Wizards
              </CardTitle>
              <p className="text-xs text-blue-600 dark:text-blue-400/80 mt-1">Automatically generate standard classes and sections to save time.</p>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start border-blue-200 hover:bg-blue-50 text-blue-700"
                  onClick={() => handleQuickSetup('standard')}
                >
                  Create Standard School Structure
                  <div className="ml-auto text-[10px] bg-blue-100 px-1.5 rounded text-blue-600">Basic</div>
                </Button>
                <div className="text-[10px] text-[var(--color-text-muted)] px-1 leading-tight mb-4">
                  Adds Nursery to Class 12, and Sections A, B, C, D.
                </div>

                <div className="h-px bg-[var(--color-border)] my-2"></div>

                <Button 
                  variant="outline" 
                  className="w-full justify-start border-emerald-200 hover:bg-emerald-50 text-emerald-700"
                  onClick={() => handleQuickSetup('cbse')}
                >
                  Setup CBSE School Template
                  <div className="ml-auto text-[10px] bg-emerald-100 px-1.5 rounded text-emerald-600">CBSE</div>
                </Button>
                <div className="text-[10px] text-[var(--color-text-muted)] px-1 leading-tight mb-4">
                  Adds Standard Classes + 7 standard CBSE Fee Heads.
                </div>

                <Button 
                  variant="outline" 
                  className="w-full justify-start border-purple-200 hover:bg-purple-50 text-purple-700"
                  onClick={() => handleQuickSetup('state')}
                >
                  Setup State Board Template
                  <div className="ml-auto text-[10px] bg-purple-100 px-1.5 rounded text-purple-600">State</div>
                </Button>
                <div className="text-[10px] text-[var(--color-text-muted)] px-1 leading-tight">
                  Adds Standard Classes + 7 standard State Board Fee Heads.
                </div>
              </div>
            </CardContent>
          </Card>
          
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg p-4 flex gap-3 text-amber-800 dark:text-amber-400">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold">Setup Tip</p>
              <p>You must create Classes and Sections here before you can add Students or define Fee Structures.</p>
            </div>
          </div>
        </div>

      </div>

      <ImportWizardModal 
        isOpen={isImportWizardOpen} 
        onClose={() => setIsImportWizardOpen(false)} 
        type="classes" 
        onSuccess={loadData} 
      />
    </div>
  );
}

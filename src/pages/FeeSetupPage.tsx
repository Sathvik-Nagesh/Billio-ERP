import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import type { Class, FeeCategory, FeeStructure, InstallmentPlan } from '@/types';
import { Button, Input } from '@/components/ui';
import { Layers, Plus, Save, Trash2, Edit2, ChevronDown, ChevronRight, X, Info } from 'lucide-react';
import { toast } from 'sonner';

export default function FeeSetupPage() {
  const { academicYear } = useAppStore();
  
  const [classes, setClasses] = useState<Class[]>([]);
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Edit states
  const [editingCategory, setEditingCategory] = useState<FeeCategory | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Matrix states
  const [expandedCell, setExpandedCell] = useState<{classId: number, catId: number} | null>(null);
  const [cellAmount, setCellAmount] = useState<number>(0);
  const [installments, setInstallments] = useState<Partial<InstallmentPlan>[]>([]);

  useEffect(() => {
    loadData();
  }, [academicYear]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [cls, cat, str] = await Promise.all([
        api.classes.list(),
        api.feeCategories.list(),
        api.feeStructures.list(academicYear)
      ]);
      setClasses(cls);
      setCategories(cat);
      setStructures(str);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  // Category management
  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    try {
      await api.feeCategories.create({ name: newCatName, description: newCatDesc, is_active: 1 });
      setIsAddingCategory(false);
      setNewCatName('');
      setNewCatDesc('');
      loadData();
      toast.success('Category added');
    } catch (err: any) {
      console.error(err);
      toast.error(`Failed to add category: ${err.message}`);
    }
  }

  async function handleDeleteCategory(id: number) {
    if (confirm('Are you sure you want to delete this category? Active structures using it will fail.')) {
      try {
        await api.feeCategories.delete(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  }

  // Matrix cell handling
  function getStructure(classId: number, catId: number) {
    return structures.find(s => s.class_id === classId && s.fee_category_id === catId);
  }

  async function openCell(classId: number, catId: number) {
    const struct = getStructure(classId, catId);
    setExpandedCell({ classId, catId });
    setCellAmount(struct ? struct.amount : 0);
    
    if (struct) {
      try {
        const insts = await api.installments.get(struct.id);
        setInstallments(insts);
      } catch (err) {
        setInstallments([]);
      }
    } else {
      setInstallments([]);
    }
  }

  function addInstallment() {
    setInstallments([...installments, { term_name: '', amount: 0, due_date: '' }]);
  }

  function updateInstallment(index: number, field: string, value: string | number) {
    const newInsts = [...installments];
    newInsts[index] = { ...newInsts[index], [field]: value };
    setInstallments(newInsts);
  }

  function removeInstallment(index: number) {
    setInstallments(installments.filter((_, i) => i !== index));
  }

  async function saveCell() {
    if (!expandedCell) return;
    const { classId, catId } = expandedCell;

    // Validate installments sum
    if (installments.length > 0) {
      const sum = installments.reduce((acc, inst) => acc + (Number(inst.amount) || 0), 0);
      if (sum !== Number(cellAmount)) {
        toast.error(`Installment amounts must sum to ${cellAmount}. Current sum: ${sum}`);
        return;
      }
    }

    try {
      const struct = await api.feeStructures.upsert(classId, catId, academicYear, Number(cellAmount));
      if (installments.length > 0) {
        await api.installments.set(struct.id, installments);
      } else {
        await api.installments.set(struct.id, []);
      }
      setExpandedCell(null);
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save fee structure');
    }
  }

  if (isLoading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="p-6 w-full h-[calc(100vh-64px)] flex flex-col animate-in fade-in">
      
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">Fee Setup</h2>
          <p className="text-sm text-[var(--color-text-muted)]">Configure fee heads and class-wise fee amounts.</p>
        </div>
        <Button onClick={async () => {
          if (!confirm('Are you sure you want to generate/assign installments to all active students based on this structure? Existing generated installments will not be duplicated.')) return;
          setIsLoading(true);
          try {
            let totalGenerated = 0;
            for (const cls of classes) {
              const count = await api.studentInstallments.generateForClass(cls.id, academicYear);
              totalGenerated += count;
            }
            toast.success(`Successfully generated ${totalGenerated} new installment records for students.`);
          } catch (err: any) {
            console.error(err);
            toast.error(`Failed to generate installments: ${err.message}`);
          } finally {
            setIsLoading(false);
          }
        }} className="bg-green-600 hover:bg-green-700 text-white shadow-sm">
          <Layers size={16} className="mr-2" /> Assign Bills to Students
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        
        {/* Left Panel: Categories */}
        <div className="w-full lg:w-80 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden shrink-0">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-800/50">
            <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-blue-600" /> Fee Heads
            </h3>
            <Button variant="ghost" size="icon" onClick={() => setIsAddingCategory(true)} className="h-8 w-8 text-blue-600 hover:bg-blue-50">
              <Plus size={18} />
            </Button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {isAddingCategory && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-3">
                <Input placeholder="Category Name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} autoFocus />
                <Input placeholder="Description (optional)" value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleAddCategory} className="w-full bg-blue-600">Save</Button>
                  <Button size="sm" variant="outline" onClick={() => setIsAddingCategory(false)} className="w-full">Cancel</Button>
                </div>
              </div>
            )}

            {categories.map(cat => (
              <div key={cat.id} className="group p-3 border border-gray-200 dark:border-slate-700 rounded-lg hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex justify-between items-start">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">{cat.name}</p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{cat.description || 'No description'}</p>
                </div>
                <button onClick={() => handleDeleteCategory(cat.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Matrix & Editor */}
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden min-h-0">
          <div className="flex-1 overflow-auto custom-scrollbar relative">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300 min-w-[120px] bg-gray-50 dark:bg-slate-800 sticky left-0 z-20 border-r border-gray-200 dark:border-slate-700">Class</th>
                  {categories.map(cat => (
                    <th key={cat.id} className="px-4 py-3 text-center font-semibold text-gray-700 dark:text-gray-300 min-w-[140px] border-r border-gray-200 dark:border-slate-700 last:border-r-0">
                      {cat.name}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white bg-blue-50 dark:bg-slate-800 sticky right-0 z-20 border-l border-gray-200 dark:border-slate-700">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {classes.map(cls => {
                  let rowTotal = 0;
                  return (
                    <tr key={cls.id} className="border-b border-gray-100 dark:border-slate-800 hover:bg-gray-50/50 dark:hover:bg-slate-800/20 group">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white sticky left-0 bg-white dark:bg-slate-900 group-hover:bg-gray-50/50 dark:group-hover:bg-slate-800/20 border-r border-gray-200 dark:border-slate-700 transition-colors">
                        {cls.name}
                      </td>
                      {categories.map(cat => {
                        const struct = getStructure(cls.id, cat.id);
                        const isExpanded = expandedCell?.classId === cls.id && expandedCell?.catId === cat.id;
                        rowTotal += struct?.amount || 0;

                        return (
                          <td key={`${cls.id}-${cat.id}`} className="p-0 border-r border-gray-200 dark:border-slate-700 last:border-r-0 relative">
                            {isExpanded ? (
                              <div 
                                className="absolute inset-0 z-30 m-[-1px] bg-white dark:bg-slate-800 border-2 border-blue-500 shadow-xl rounded min-w-[320px] max-w-sm p-4 h-auto flex flex-col overflow-hidden"
                                tabIndex={-1}
                                onBlur={(e) => {
                                  // Save when focus leaves the popup completely
                                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                    saveCell();
                                  }
                                }}
                              >
                                <div className="flex justify-between items-center mb-3">
                                  <h4 className="font-bold text-gray-900 dark:text-white text-sm">{cls.name} - {cat.name}</h4>
                                  <button onClick={() => setExpandedCell(null)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
                                </div>
                                <div className="mb-4">
                                  <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Total Amount (₹)</label>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    value={cellAmount === 0 ? '' : cellAmount} 
                                    onChange={(e) => setCellAmount(e.target.value ? Number(e.target.value) : 0)} 
                                    onFocus={(e) => e.target.select()}
                                    onKeyDown={(e) => { 
                                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                                      if (e.key === 'Enter') saveCell(); 
                                    }}
                                    className="font-bold text-lg" 
                                    autoFocus 
                                  />
                                </div>
                                
                                <div className="flex-1 overflow-y-auto mb-4 space-y-2 max-h-48 custom-scrollbar">
                                  <div className="flex justify-between items-center">
                                    <label className="text-xs font-medium text-gray-600 dark:text-slate-400">Installments / Terms</label>
                                    <button onClick={addInstallment} className="text-xs text-blue-600 font-medium hover:underline flex items-center"><Plus size={12} className="mr-1"/> Add</button>
                                  </div>
                                  {installments.length === 0 ? (
                                    <p className="text-xs text-gray-400 italic">One-time payment (no installments)</p>
                                  ) : (
                                    installments.map((inst, idx) => (
                                      <div key={idx} className="flex gap-2 items-center bg-gray-50 dark:bg-slate-900 p-2 rounded border border-gray-200 dark:border-slate-700">
                                        <div className="flex-1 space-y-2">
                                          <input type="text" placeholder="Term (e.g. Q1)" value={inst.term_name || ''} onChange={(e) => updateInstallment(idx, 'term_name', e.target.value)} className="w-full text-xs p-1.5 border rounded dark:bg-slate-800 dark:border-slate-600" />
                                          <div className="flex gap-2">
                                            <input 
                                              type="number" 
                                              placeholder="₹ Amount" 
                                              value={inst.amount === 0 ? '' : inst.amount} 
                                              onChange={(e) => updateInstallment(idx, 'amount', e.target.value ? Number(e.target.value) : 0)} 
                                              onFocus={(e) => e.target.select()}
                                              onKeyDown={(e) => {
                                                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                                                if (e.key === 'Enter') saveCell();
                                              }}
                                              className="w-1/2 text-xs p-1.5 border rounded dark:bg-slate-800 dark:border-slate-600" 
                                            />
                                            <input type="date" value={inst.due_date || ''} onChange={(e) => updateInstallment(idx, 'due_date', e.target.value)} className="w-1/2 text-xs p-1.5 border rounded dark:bg-slate-800 dark:border-slate-600" />
                                          </div>
                                        </div>
                                        <button onClick={() => removeInstallment(idx)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={14} /></button>
                                      </div>
                                    ))
                                  )}
                                </div>
                                
                                <div className="mt-auto pt-2 flex items-center justify-center text-gray-400 dark:text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                                  <Save size={12} className="mr-1" /> Auto-saves on Enter or Blur
                                </div>
                              </div>
                            ) : (
                                <div 
                                  onClick={() => openCell(cls.id, cat.id)}
                                  onFocus={() => openCell(cls.id, cat.id)}
                                  tabIndex={0}
                                  className="w-full h-full min-h-[48px] px-4 py-3 flex items-center justify-center cursor-pointer group/cell hover:bg-blue-50/50 dark:hover:bg-blue-900/20 focus:bg-blue-50/50 focus:outline-none transition-colors"
                                >
                                {struct ? (
                                  <span className="font-medium text-gray-900 dark:text-white">{struct.amount > 0 ? `₹${struct.amount}` : '-'}</span>
                                ) : (
                                  <span className="text-gray-300 dark:text-slate-600">-</span>
                                )}
                                <Edit2 size={12} className="absolute right-2 text-blue-500 opacity-0 group-hover/cell:opacity-100 transition-opacity" />
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right font-bold text-gray-900 dark:text-white sticky right-0 bg-blue-50/30 dark:bg-slate-800/50 border-l border-gray-200 dark:border-slate-700">
                        ₹{rowTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-slate-800/80 border-t border-gray-200 dark:border-slate-800 text-sm text-gray-600 dark:text-slate-400 flex items-center gap-2">
            <Info size={16} className="text-blue-500" />
            Click on any cell to edit the fee amount and configure installment plans.
          </div>
        </div>
      </div>
    </div>
  );
}

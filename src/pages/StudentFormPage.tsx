import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import type { StudentCreateInput, StudentUpdateInput, Class, Section, StudentStatus, Gender } from '@/types';
import { previewAdmissionNumber } from '@/lib/utils/admissionNumber';
import { Button, Input, Select, AssetImage } from '@/components/ui';
import { ArrowLeft, Save, Upload, X, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function StudentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { academicYear } = useAppStore();
  const { school } = useSchoolStore();
  
  const isEditing = !!id;
  
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<StudentCreateInput>({
    name: '',
    admission_number: '',
    roll_number: '',
    class_id: null,
    section_id: null,
    academic_year: academicYear,
    parent_name: '',
    parent_mobile: '',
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
    concession_reason: '',
    status: 'active'
  });

  useEffect(() => {
    async function load() {
      try {
        const [cls, sec] = await Promise.all([
          api.classes.list(),
          api.sections.list()
        ]);
        setClasses(cls);
        setSections(sec);
        
        if (isEditing) {
          const student = await api.students.get(Number(id));
          if (student) {
            setFormData({
              name: student.name,
              admission_number: student.admission_number,
              roll_number: student.roll_number || '',
              class_id: student.class_id,
              section_id: student.section_id,
              academic_year: student.academic_year,
              parent_name: student.parent_name || '',
              parent_mobile: student.parent_mobile || '',
              parent_whatsapp: student.parent_whatsapp || '',
              parent_email: student.parent_email || '',
              address: student.address || '',
              date_of_birth: student.date_of_birth || '',
              gender: student.gender || '',
              blood_group: student.blood_group || '',
              secondary_contact: student.secondary_contact || '',
              transport_required: student.transport_required,
              hostel_required: student.hostel_required,
              photo: student.photo,
              concession_amount: student.concession_amount,
              concession_reason: student.concession_reason || '',
              status: student.status
            });
          }
        } else if (school) {
          // Generate default admission number for new student
          setFormData(prev => ({
            ...prev,
            admission_number: previewAdmissionNumber(school)
          }));
        }
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [id, isEditing, academicYear, school]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked ? 1 : 0 }));
    } else if (name === 'class_id' || name === 'section_id') {
      setFormData(prev => ({ ...prev, [name]: value ? Number(value) : null }));
    } else if (name === 'concession_amount') {
      setFormData(prev => ({ ...prev, [name]: Number(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      if (window.api?.app?.saveAsset) {
        const path = await window.api.app.saveAsset(`student_${Date.now()}.png`, base64);
        setFormData(prev => ({ ...prev, photo: path }));
      } else {
        setFormData(prev => ({ ...prev, photo: base64 }));
      }
    };
    reader.readAsDataURL(file);
  };

  const copyMobileToWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault();
    setFormData(prev => ({ ...prev, parent_whatsapp: prev.parent_mobile }));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isEditing) {
        await api.students.update(Number(id), formData);
      } else {
        await api.students.create(formData);
        // Automatically increment last_admission_number in settings if it matches the pattern
        if (school && formData.admission_number === previewAdmissionNumber(school)) {
           await api.school.update({ last_admission_number: (school.last_admission_number || 0) + 1 });
        }
      }
      navigate('/students');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to save student.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 w-full animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/students')} className="rounded-full">
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isEditing ? 'Edit Student Profile' : 'New Admission'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              {isEditing ? `Updating records for ${formData.name}` : 'Enter details for the new student.'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Photo Upload */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center gap-6">
          <div className="w-32 h-32 rounded-2xl bg-gray-100 dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-600 flex items-center justify-center overflow-hidden relative group shrink-0">
            {formData.photo ? (
              <>
                <AssetImage src={formData.photo} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button type="button" onClick={() => setFormData(prev => ({ ...prev, photo: null }))} className="text-white hover:text-red-400 p-2">
                    <X size={24} />
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center p-4">
                <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                <span className="text-xs text-gray-500">Upload Photo</span>
              </div>
            )}
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handlePhotoUpload}
            />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Student Photograph</h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 mb-4 max-w-md">
              Upload a square, clear face photo. This will be used for the ID card and reports. Max size 2MB.
            </p>
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
              Choose Image
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Basic Information */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-lg font-semibold border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">Academic Details</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Student Full Name *</label>
                <Input name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Rahul Kumar" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Admission No *</label>
                <Input name="admission_number" value={formData.admission_number} onChange={handleChange} required placeholder="e.g. 2501" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Roll No</label>
                <Input name="roll_number" value={formData.roll_number} onChange={handleChange} placeholder="Optional" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Class *</label>
                <Select name="class_id" value={formData.class_id || ''} onChange={handleChange} required>
                  <option value="">Select Class</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Section</label>
                <Select name="section_id" value={formData.section_id || ''} onChange={handleChange}>
                  <option value="">No Section</option>
                  {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Date of Birth</label>
                <Input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Gender</label>
                <Select name="gender" value={formData.gender} onChange={handleChange}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Blood Group</label>
                <Select name="blood_group" value={formData.blood_group} onChange={handleChange}>
                  <option value="">Select</option>
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </Select>
              </div>

              <div className="col-span-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Current Status</label>
                <Select name="status" value={formData.status} onChange={handleChange} required>
                  <option value="active">Active (Currently Studying)</option>
                  <option value="inactive">Inactive (Left / Dropped out)</option>
                  <option value="alumni">Alumni (Graduated)</option>
                </Select>
              </div>
            </div>
          </div>

          {/* Parent & Contact Information */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-lg font-semibold border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">Parent & Contact</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Father / Guardian Name *</label>
                <Input name="parent_name" value={formData.parent_name} onChange={handleChange} required placeholder="Full Name" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Primary Mobile *</label>
                  <Input name="parent_mobile" value={formData.parent_mobile} onChange={handleChange} required placeholder="10 digit number" />
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">WhatsApp No</label>
                    <button type="button" onClick={copyMobileToWhatsApp} className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1" title="Copy from Primary">
                      {copied ? <Check size={12} /> : <Copy size={12} />} Same
                    </button>
                  </div>
                  <Input name="parent_whatsapp" value={formData.parent_whatsapp} onChange={handleChange} placeholder="For reminders" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Email Address</label>
                <Input type="email" name="parent_email" value={formData.parent_email} onChange={handleChange} placeholder="Optional" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Secondary Contact</label>
                <Input name="secondary_contact" value={formData.secondary_contact} onChange={handleChange} placeholder="Optional (e.g. Mother's Number)" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Residential Address</label>
                <textarea 
                  name="address" 
                  value={formData.address} 
                  onChange={handleChange} 
                  className="w-full rounded-md border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                  placeholder="Complete address..."
                />
              </div>

              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="transport_required" checked={formData.transport_required === 1} onChange={handleChange} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
                  <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Requires Transport</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="hostel_required" checked={formData.hostel_required === 1} onChange={handleChange} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
                  <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Requires Hostel</span>
                </label>
              </div>
            </div>
          </div>

          {/* Concession & Scholarships (Full Width) */}
          <div className="col-span-1 md:col-span-2 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 p-6 rounded-xl border border-emerald-100 dark:border-emerald-900/30 shadow-sm">
            <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-400 mb-4">Scholarship & Fee Concession</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-emerald-900 dark:text-emerald-300 mb-1">Annual Concession Amount (₹)</label>
                <Input type="number" min="0" step="0.01" name="concession_amount" value={formData.concession_amount} onChange={handleChange} className="border-emerald-200 focus:ring-emerald-500" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-emerald-900 dark:text-emerald-300 mb-1">Reason / Remarks</label>
                <Input name="concession_reason" value={formData.concession_reason} onChange={handleChange} placeholder="e.g. Merit Scholarship, Staff Child" className="border-emerald-200 focus:ring-emerald-500" />
              </div>
            </div>
            <p className="text-xs text-emerald-700 dark:text-emerald-500 mt-3">
              Note: This concession amount will be proportionally deducted from the student's fee invoices across all installments.
            </p>
          </div>

        </div>

        <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={() => navigate('/students')} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 min-w-[120px]">
            {isLoading ? 'Saving...' : <><Save size={16} className="mr-2" /> Save Student</>}
          </Button>
        </div>
      </form>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { api } from '@/lib/api';
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { School, CheckCircle2, ChevronRight, Wand2, Upload, AlertCircle, Briefcase } from 'lucide-react';
import logoImage from '@/assets/logo.png';
import { toast } from 'sonner';

const steps = [
  { id: 1, title: 'School Profile', description: 'Basic information' },
  { id: 2, title: 'Academic Setup', description: 'Classes & Sections' },
  { id: 3, title: 'Fee Heads', description: 'Categories of fees' },
  { id: 4, title: 'Complete', description: 'Ready to launch' }
];

export default function SetupWizardPage() {
  const navigate = useNavigate();
  const { school, updateSchool } = useSchoolStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);

  // Step 1 State
  const [profileData, setProfileData] = useState({
    name: school?.name && school.name !== 'My School' ? school.name : '',
    address: school?.address || '',
    phone: school?.phone || '',
    email: school?.email || '',
    logo: school?.logo || ''
  });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setProfileData(prev => ({ ...prev, logo: evt.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    if (!profileData.name.trim()) return toast.error('School Name is required');
    setIsProcessing(true);
    try {
      await updateSchool(profileData);
      setCurrentStep(2);
    } catch (err) {
      toast.error('Failed to save school profile.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Step 2 & 3: Preset Logic
  const handlePresetSetup = async (preset: 'standard' | 'cbse' | 'icse' | 'state') => {
    const defaultClasses = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
    const defaultSections = ['A', 'B', 'C', 'D'];
    
    setIsProcessing(true);
    try {
      const existingClasses = await api.classes.list();
      const existingSections = await api.sections.list();
      
      for (const name of defaultClasses) {
        if (!existingClasses.find(c => c.name.toLowerCase() === name.toLowerCase())) {
          await api.classes.add(name);
        }
      }
      for (const name of defaultSections) {
        if (!existingSections.find(s => s.name.toLowerCase() === name.toLowerCase())) {
          await api.sections.add(name);
        }
      }

      if (preset === 'cbse' || preset === 'icse' || preset === 'state') {
        let feeHeads = ['Tuition Fee', 'Admission Fee', 'Exam Fee', 'Transport Fee', 'Library Fee', 'Computer Lab Fee', 'Misc Fee'];
        if (preset === 'icse') {
          feeHeads = ['Tuition Fee', 'Admission Fee', 'Exam Fee', 'Transport Fee', 'Library Fee', 'Computer Lab Fee', 'Development Fee', 'Co-Curricular Fee'];
        }
        const existingCats = await api.feeCategories.list();
        for (const head of feeHeads) {
          if (!existingCats.find(c => c.name.toLowerCase() === head.toLowerCase())) {
            await api.feeCategories.create({ name: head, description: `Standard ${preset.toUpperCase()} ${head}`, is_active: 1 });
          }
        }
      }

      // If preset includes fee heads, jump to step 4, else step 3.
      setCurrentStep(preset === 'standard' ? 3 : 4);
    } catch (err) {
      toast.error('Failed to apply preset.');
    } finally {
      setIsProcessing(false);
    }
  };

  const finishSetup = () => {
    navigate('/');
  };

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-slate-950 flex flex-col overflow-y-auto custom-scrollbar p-4 md:p-8">
      
      <div className="max-w-4xl w-full mx-auto my-auto py-6">
        <div className="text-center mb-10">
          <div className="w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Welcome to Billio</h1>
          <p className="text-slate-500 mt-2">Let's set up your school in less than 5 minutes.</p>
        </div>

        {/* Stepper Header */}
        <div className="flex justify-between items-center mb-8 relative">
          <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-slate-200 dark:bg-slate-800 -z-10 transform -translate-y-1/2"></div>
          {steps.map(step => (
            <div key={step.id} className="flex flex-col items-center gap-2 bg-slate-50 dark:bg-slate-950 px-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 transition-colors ${
                currentStep > step.id 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : currentStep === step.id 
                    ? 'bg-white dark:bg-slate-900 border-blue-600 text-blue-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
              }`}>
                {currentStep > step.id ? <CheckCircle2 size={20} /> : step.id}
              </div>
              <span className={`text-xs font-medium ${currentStep >= step.id ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                {step.title}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1: Profile */}
        {currentStep === 1 && (
          <Card className="shadow-xl border-0">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl">School Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-4">
              <div className="flex justify-center mb-6">
                <div className="relative group cursor-pointer">
                  <div className="w-24 h-24 rounded-full border-4 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center">
                    {profileData.logo ? (
                      <img src={profileData.logo} alt="Logo" className="w-full h-full object-contain p-2" />
                    ) : (
                      <Upload size={32} className="text-slate-300" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-medium">Upload</span>
                  </div>
                  <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleLogoUpload} />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">School Name *</label>
                  <Input 
                    value={profileData.name} 
                    onChange={e => setProfileData({...profileData, name: e.target.value})} 
                    placeholder="e.g. St. Xavier's High School"
                    className="h-12 text-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Address</label>
                  <Input 
                    value={profileData.address} 
                    onChange={e => setProfileData({...profileData, address: e.target.value})} 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Phone Number</label>
                    <Input 
                      value={profileData.phone} 
                      onChange={e => setProfileData({...profileData, phone: e.target.value})} 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <Input 
                      value={profileData.email} 
                      onChange={e => setProfileData({...profileData, email: e.target.value})} 
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex justify-end">
                <Button onClick={handleSaveProfile} disabled={isProcessing || !profileData.name} className="bg-blue-600 hover:bg-blue-700 h-11 px-8 text-base">
                  Continue <ChevronRight size={18} className="ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Academic Setup */}
        {currentStep === 2 && (
          <Card className="shadow-xl border-0">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl">Academic Structure</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-6">
              <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-xl border border-blue-100 dark:border-blue-900/50 mb-6 text-center">
                <p className="text-blue-800 dark:text-blue-300 font-medium">Choose a preset to instantly generate your classes and sections.</p>
                <p className="text-sm text-blue-600/80 dark:text-blue-400 mt-1">You can always edit these later in the Settings.</p>
              </div>

              <div className="grid md:grid-cols-4 gap-4">
                <button 
                  onClick={() => handlePresetSetup('cbse')}
                  disabled={isProcessing}
                  className="p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-left transition-all group disabled:opacity-50"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Wand2 size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">CBSE School</h3>
                  <p className="text-xs text-slate-500">Nursery to Class 12 + 7 Standard CBSE Fee Heads.</p>
                </button>

                <button 
                  onClick={() => handlePresetSetup('icse')}
                  disabled={isProcessing}
                  className="p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-left transition-all group disabled:opacity-50"
                >
                  <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <School size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">ICSE School</h3>
                  <p className="text-xs text-slate-500">Nursery to Class 12 + 8 Standard ICSE Fee Heads.</p>
                </button>

                <button 
                  onClick={() => handlePresetSetup('state')}
                  disabled={isProcessing}
                  className="p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-left transition-all group disabled:opacity-50"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <School size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">State Board</h3>
                  <p className="text-xs text-slate-500">Standard Classes + 7 Standard State Board Fee Heads.</p>
                </button>

                <button 
                  onClick={() => handlePresetSetup('standard')}
                  disabled={isProcessing}
                  className="p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-left transition-all group disabled:opacity-50"
                >
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Briefcase size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Basic Structure</h3>
                  <p className="text-xs text-slate-500">Nursery to Class 12 only. (No fees configured).</p>
                </button>
              </div>

              <div className="text-center mt-6">
                <button onClick={() => setCurrentStep(3)} className="text-slate-400 hover:text-slate-600 text-sm font-medium">
                  Skip for now, I'll set up manually
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Fee Heads (Only shown if Basic/Skip chosen) */}
        {currentStep === 3 && (
          <Card className="shadow-xl border-0">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl">Fee Heads Setup</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-center">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={40} className="text-amber-500" />
              </div>
              <h3 className="text-lg font-medium mb-2">Define your Fee Types</h3>
              <p className="text-slate-500 mb-8 max-w-md mx-auto">
                You chose to skip the preset. You will need to manually add your Fee Heads (like Tuition, Transport, Admission) in the settings later.
              </p>
              
              <Button onClick={() => setCurrentStep(4)} className="bg-blue-600 hover:bg-blue-700 h-11 px-8 text-base">
                Continue to Dashboard <ChevronRight size={18} className="ml-2" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Complete */}
        {currentStep === 4 && (
          <Card className="shadow-xl border-0 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 h-32"></div>
            <CardContent className="pt-0 text-center pb-10">
              <div className="w-24 h-24 bg-white dark:bg-slate-900 rounded-full border-4 border-slate-50 dark:border-slate-950 flex items-center justify-center mx-auto -mt-12 mb-6 shadow-lg">
                <CheckCircle2 size={48} className="text-emerald-500" />
              </div>
              
              <h2 className="text-3xl font-bold mb-2">You're All Set!</h2>
              <p className="text-slate-500 max-w-md mx-auto mb-8">
                Your school profile and core structure are configured. You can now import students or start collecting fees.
              </p>

              <div className="flex justify-center gap-4">
                <Button onClick={finishSetup} className="bg-blue-600 hover:bg-blue-700 h-12 px-8 text-lg font-semibold rounded-full shadow-lg shadow-blue-500/30">
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}

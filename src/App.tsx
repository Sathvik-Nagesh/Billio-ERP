import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import HomePage from '@/pages/HomePage';
import StudentsPage from '@/pages/StudentsPage';
import StudentFormPage from '@/pages/StudentFormPage';
import StudentDetailPage from '@/pages/StudentDetailPage';
import FeeSetupPage from '@/pages/FeeSetupPage';
import FeeCollectionPage from '@/pages/FeeCollectionPage';
import BulkFeeCollectionPage from '@/pages/BulkFeeCollectionPage';
import FeeHistoryPage from '@/pages/FeeHistoryPage';
import ReportsPage from '@/pages/ReportsPage';
import IDCardsPage from '@/pages/IDCardsPage';
import ReminderCenterPage from '@/pages/ReminderCenterPage';
import SettingsPage from '@/pages/SettingsPage';
import AcademicSetupPage from '@/pages/AcademicSetupPage';
import SetupWizardPage from '@/pages/SetupWizardPage';
import { useThemeStore } from '@/stores/useThemeStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { Toaster } from 'sonner';

function AppInit() {
  const { mode } = useThemeStore();
  const { loadSchool } = useSchoolStore();

  useEffect(() => {
    // Apply theme on mount
    document.documentElement.classList.toggle('dark', mode === 'dark');
    // Load school settings
    loadSchool();
  }, [mode, loadSchool]);

  return null;
}

function PrivateRoutes() {
  const { school, isLoaded } = useSchoolStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoaded && (!school?.name || school.name === 'My School')) {
      navigate('/setup');
    }
  }, [school, isLoaded, navigate]);

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/students/new" element={<StudentFormPage />} />
        <Route path="/students/edit/:id" element={<StudentFormPage />} />
        <Route path="/students/:id" element={<StudentDetailPage />} />
        
        <Route path="/fee-setup" element={<FeeSetupPage />} />
        <Route path="/fee-collection" element={<FeeCollectionPage />} />
        <Route path="/fee-collection/bulk" element={<BulkFeeCollectionPage />} />
        <Route path="/fee-history" element={<FeeHistoryPage />} />
        
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/id-cards" element={<IDCardsPage />} />
        <Route path="/reminders" element={<ReminderCenterPage />} />
        
        <Route path="/academic-setup" element={<AcademicSetupPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppInit />
      <Routes>
        <Route path="/setup" element={<SetupWizardPage />} />
        <Route path="/*" element={<PrivateRoutes />} />
      </Routes>
      <Toaster position="bottom-right" richColors />
    </HashRouter>
  );
}

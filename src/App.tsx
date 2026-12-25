import { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { initializeDefaults } from './lib/db';

// مكونات الهيكل العام الثابتة (يتم تحميلها فوراً لتسريع ظهور الهيكل)
import Layout from './components/Layout';

// شاشة تحميل موحدة متجاوبة وسريعة
const GlobalLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 transition-colors duration-200">
    <div className="text-center">
      <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full mx-auto mb-4" />
      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">جاري التحميل... / Loading...</p>
    </div>
  </div>
);

// ============ Lazy Loading: Public Pages ============
const Home = lazy(() => import('./pages/Home'));
const DoctorsPage = lazy(() => import('./pages/Doctors').then(m => ({ default: m.DoctorsPage })));
const DoctorProfile = lazy(() => import('./pages/Doctors').then(m => ({ default: m.DoctorProfile })));
const Services = lazy(() => import('./pages/Services'));
const BlogList = lazy(() => import('./pages/Blog').then(m => ({ default: m.BlogList })));
const BlogDetail = lazy(() => import('./pages/Blog').then(m => ({ default: m.BlogDetail })));
const FAQ = lazy(() => import('./pages/FAQ'));
const Contact = lazy(() => import('./pages/Contact'));
const DoctorPartnershipExperience = lazy(() => import('./features/doctor-partnership/DoctorPartnershipExperience'));
const DoctorPartnershipAdmin = lazy(() => import('./features/doctor-partnership/DoctorPartnershipAdmin'));
const ConsultationForm = lazy(() => import('./pages/ConsultationForm'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const Login = lazy(() => import('./pages/Login'));
const AdminTest = lazy(() => import('./pages/AdminTest'));

// ============ Lazy Loading: Admin Pages ============
const AdminLayout = lazy(() => import('./admin/AdminLayout'));
const Dashboard = lazy(() => import('./admin/Dashboard'));
const DoctorManager = lazy(() => import('./admin/DoctorManager'));
const ServiceManager = lazy(() => import('./admin/ServiceManager'));
const ConsultationManager = lazy(() => import('./admin/ConsultationManager'));
const BlogManager = lazy(() => import('./admin/ContentManagers').then(m => ({ default: m.BlogManager })));
const FAQManager = lazy(() => import('./admin/ContentManagers').then(m => ({ default: m.FAQManager })));
const TestimonialsManager = lazy(() => import('./admin/ContentManagers').then(m => ({ default: m.TestimonialsManager })));
const PosterManager = lazy(() => import('./admin/ContentManagers').then(m => ({ default: m.PosterManager })));
const HomeManager = lazy(() => import('./admin/ContentManagers').then(m => ({ default: m.HomeManager })));
const PatientsManager = lazy(() => import('./admin/PatientManagers').then(m => ({ default: m.PatientsManager })));
const PrescriptionsManager = lazy(() => import('./admin/PatientManagers').then(m => ({ default: m.PrescriptionsManager })));
const SettingsManager = lazy(() => import('./admin/SettingsManagers').then(m => ({ default: m.SettingsManager })));
const ThemeManager = lazy(() => import('./admin/SettingsManagers').then(m => ({ default: m.ThemeManager })));
const TranslationManager = lazy(() => import('./admin/SettingsManagers').then(m => ({ default: m.TranslationManager })));
const PaymentManager = lazy(() => import('./admin/SettingsManagers').then(m => ({ default: m.PaymentManager })));
const ContactPage = lazy(() => import('./admin/ContactPage'));

// Initialize defaults on first load
initializeDefaults();

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) return <GlobalLoader />;
  
  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  
  return <>{children}</>;
}

// Main App Routes
function AppRoutes() {
  return (
    <Suspense fallback={<GlobalLoader />}>
      <Routes>
        {/* DEBUG: Test route */}
        <Route path="/test" element={<AdminTest />} />
        
        {/* ============ ADMIN ROUTES ============ */}
        <Route path="/admin/login" element={<Login />} />
        
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="home" element={<HomeManager />} />
          <Route path="doctors" element={<DoctorManager />} />
          <Route path="doctor-partnership" element={<DoctorPartnershipAdmin />} />
          <Route path="services" element={<ServiceManager />} />
          <Route path="blog" element={<BlogManager />} />
          <Route path="faq" element={<FAQManager />} />
          <Route path="testimonials" element={<TestimonialsManager />} />
          <Route path="posters" element={<PosterManager />} />
          <Route path="consultations" element={<ConsultationManager />} />
          <Route path="patients" element={<PatientsManager />} />
          <Route path="prescriptions" element={<PrescriptionsManager />} />
          <Route path="payments" element={<PaymentManager />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="settings" element={<SettingsManager />} />
          <Route path="translations" element={<TranslationManager />} />
          <Route path="theme" element={<ThemeManager />} />
        </Route>
        
        {/* ============ PUBLIC ROUTES ============ */}
        <Route path="/" element={<Layout><Home /></Layout>} />
        <Route path="/doctors" element={<Layout><DoctorsPage /></Layout>} />
        <Route path="/doctors/:id" element={<Layout><DoctorProfile /></Layout>} />
        <Route path="/services" element={<Layout><Services /></Layout>} />
        <Route path="/blog" element={<Layout><BlogList /></Layout>} />
        <Route path="/blog/:id" element={<Layout><BlogDetail /></Layout>} />
        <Route path="/faq" element={<Layout><FAQ /></Layout>} />
        <Route path="/contact" element={<Layout><Contact /></Layout>} />
        <Route path="/doctor-partnership" element={<Layout><DoctorPartnershipExperience /></Layout>} />
        <Route path="/doctor-partnership/status" element={<Layout><DoctorPartnershipExperience initialStage="status" /></Layout>} />
        <Route path="/consultation" element={<Layout><ConsultationForm /></Layout>} />
        <Route path="/payment/:id" element={<Layout><PaymentPage /></Layout>} />
        
        {/* ============ CATCH-ALL ============ */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

// Main App with providers
export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AppRoutes />
          </LanguageProvider>
        </ThemeProvider>
      </AuthProvider>
    </HashRouter>
  );
}

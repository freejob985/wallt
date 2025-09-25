import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginForm } from './components/Auth/LoginForm';
import { Navbar } from './components/Layout/Navbar';
import { Sidebar } from './components/Layout/Sidebar';
import { MobileDrawer } from './components/Layout/MobileDrawer';
import { PWAInstallPrompt } from './components/Common';
import { AdminDashboard } from './components/Dashboard/AdminDashboard';
import { WalletManager } from './components/Wallets/WalletManager';
import { LineManager } from './components/Lines/LineManager';
import { TransactionManager } from './components/Transactions/TransactionManager';
import { TransactionDetailsPage } from './components/Transactions/TransactionDetailsPage';
import { ShortUrlRedirect } from './components/ShortUrl/ShortUrlRedirect';
import { UserDashboard } from './components/Dashboard/UserDashboard';
import { UserWalletView } from './components/Wallets/UserWalletView';
import { UserRequestsList } from './components/Requests/UserRequestsList';
import { UserStatistics } from './components/Statistics/UserStatistics';
import { StatisticsManager } from './components/Statistics/StatisticsManager';
import { SettingsManager } from './components/Settings/SettingsManager';
import { RequestsManager } from './components/Requests/RequestsManager';
import { UsersDashboard } from './components/Users/UsersDashboard';
import { 
  Wallet, 
  Phone, 
  ArrowUpDown, 
  BarChart3, 
  Users,
  Star,
  Settings,
  Home
} from 'lucide-react';

function AppContent() {
  const { currentUser, userData, loading, loginAsUser } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();

  const isAdmin = userData?.role === 'admin';

  // Check if we're on a transaction details page
  const isTransactionPage = location.pathname.startsWith('/transaction/');

  const adminTabs = [
    { id: 'dashboard', name: 'لوحة التحكم', icon: Home },
    { id: 'wallets', name: 'المحافظ', icon: Wallet },
    { id: 'lines', name: 'الخطوط', icon: Phone },
    { id: 'starred', name: 'الخطوط المميزة', icon: Star },
    { id: 'transactions', name: 'العمليات', icon: ArrowUpDown },
    { id: 'requests', name: 'طلبات المستخدمين', icon: Users },
    { id: 'users', name: 'إدارة المستخدمين', icon: Users },
    { id: 'statistics', name: 'الإحصائيات', icon: BarChart3 },
    { id: 'settings', name: 'الإعدادات', icon: Settings },
  ];

  const userTabs = [
    { id: 'dashboard', name: 'لوحة التحكم', icon: Home },
    { id: 'wallets', name: 'المحافظ', icon: Wallet },
    { id: 'requests', name: 'طلباتي', icon: ArrowUpDown },
    { id: 'statistics', name: 'إحصائياتي', icon: BarChart3 },
  ];

  const tabs = isAdmin ? adminTabs : userTabs;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginForm />;
  }

  // If we're on a transaction details page, render it directly
  if (isTransactionPage) {
    return <TransactionDetailsPage />;
  }

  const renderContent = () => {
    if (!isAdmin) {
      // User dashboard
      switch (activeTab) {
        case 'dashboard':
          return <UserDashboard />;
        case 'wallets':
          return <UserWalletView />;
        case 'requests':
          return <UserRequestsList />;
        case 'statistics':
          return <UserStatistics />;
        default:
          return <UserDashboard />;
      }
    }

    // Admin dashboard
    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'wallets':
        return <WalletManager />;
      case 'lines':
        return <LineManager />;
      case 'starred':
        return <LineManager />; // TODO: Add starred filter
      case 'transactions':
        return <TransactionManager />;
      case 'requests':
        return <RequestsManager />;
      case 'users':
        return <UsersDashboard onUserLogin={loginAsUser} />;
      case 'statistics':
        return <StatisticsManager />;
      case 'settings':
        return <SettingsManager />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex" dir="rtl">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <MobileDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tabs={tabs}
      />
      
      <div className="flex-1 flex flex-col">
        <Navbar onMenuClick={() => setMobileDrawerOpen(true)} />
        
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  // Check if running in StackBlitz environment
  const isStackBlitz = window.location.hostname.includes('stackblitz') || 
                       window.location.hostname.includes('webcontainer');
  
  useEffect(() => {
    // Only try to register service worker if not in StackBlitz
    if (!isStackBlitz && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then(registration => {
            console.log('Service Worker registered with scope:', registration.scope);
          })
          .catch(error => {
            console.error('Service Worker registration failed:', error);
          });
      });
    } else {
      console.log('Service Workers not available in this environment, using alternative PWA approach');
    }
    
    // Add to home screen data to localStorage for our custom implementation
    if (!localStorage.getItem('pwa-data')) {
      localStorage.setItem('pwa-data', JSON.stringify({
        appName: 'نظام إدارة المحافظ',
        appShortName: 'المحافظ',
        appDescription: 'نظام متكامل لإدارة المحافظ الإلكترونية والخطوط',
        appIcon: '/icon-192.png',
        installDate: null
      }));
    }
  }, []);

  return (
    <AuthProvider>
      <Router>
        <Toaster />
        <PWAInstallPrompt />
        <Routes>
          <Route path="/transaction/:transactionId" element={<TransactionDetailsPage />} />
          <Route path="/s/:shortCode" element={<ShortUrlRedirect />} />
          <Route path="*" element={<AppContent />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
import React from 'react';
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
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const { userData } = useAuth();
  const isAdmin = userData?.role === 'admin';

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

  return (
    <div className="bg-white shadow-sm border-r border-gray-200 w-64 min-h-screen hidden lg:block">
      <nav className="mt-5 px-2">
        <div className="space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  activeTab === tab.id
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                } group border-r-2 py-2 px-3 flex items-center text-sm font-medium w-full text-right transition-colors`}
              >
                <Icon className="ml-3 h-5 w-5" />
                {tab.name}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
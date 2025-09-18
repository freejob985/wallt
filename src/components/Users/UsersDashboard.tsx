import { useState } from 'react';
import { 
  Users, 
  LogIn, 
  BarChart3, 
  Settings,
  UserPlus,
  Shield,
  Activity
} from 'lucide-react';
import { UsersManager } from './UsersManager';
import { UserLoginManager } from './UserLoginManager';
import { UserStatistics } from './UserStatistics';

interface UsersDashboardProps {
  onUserLogin: (user: any) => void;
}

export function UsersDashboard({ onUserLogin }: UsersDashboardProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'login' | 'statistics'>('users');

  const tabs = [
    {
      id: 'users',
      name: 'إدارة المستخدمين',
      icon: Users,
      description: 'عرض وإدارة جميع المستخدمين'
    },
    {
      id: 'login',
      name: 'تسجيل الدخول المباشر',
      icon: LogIn,
      description: 'تسجيل الدخول باسم مستخدم محدد'
    },
    {
      id: 'statistics',
      name: 'إحصائيات المستخدمين',
      icon: BarChart3,
      description: 'إحصائيات ونشاط المستخدمين'
    }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'users':
        return <UsersManager />;
      case 'login':
        return <UserLoginManager onUserLogin={onUserLogin} />;
      case 'statistics':
        return <UserStatistics />;
      default:
        return <UsersManager />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-3 bg-blue-100 rounded-full">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">لوحة إدارة المستخدمين</h1>
              <p className="text-sm text-gray-500">إدارة شاملة للمستخدمين والتحكم في الوصول</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <div className="text-right">
              <div className="text-sm text-gray-500">النظام</div>
              <div className="font-semibold text-gray-900">إدارة المستخدمين</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 rtl:space-x-reverse px-6" aria-label="Tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                    isActive
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className={`h-5 w-5 ml-2 ${
                    isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                  }`} />
                  <div className="text-right">
                    <div>{tab.name}</div>
                    <div className="text-xs text-gray-400">{tab.description}</div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
        
        <div className="p-6">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

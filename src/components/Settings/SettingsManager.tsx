import { useState, useEffect } from 'react';
import { 
  Settings, 
  Shield, 
  Bell, 
  Database,
  Download,
  Trash2,
  Save,
  RefreshCw,
  Calculator,
  Link2,
  Type
} from 'lucide-react';
import { ref, get, set } from 'firebase/database';
import { database } from '../../lib/firebase';
import { showSuccess, showError, confirmAction } from '../../utils/toast';
import { CommissionManager } from './CommissionManager';
import { ShortUrlManager } from '../ShortUrl/ShortUrlManager';
import { CustomFieldsSettings } from './CustomFieldsSettings';

interface SystemSettings {
  siteName: string;
  siteDescription: string;
  defaultCommissionRate: number;
  maxDailyTransactions: number;
  enableNotifications: boolean;
  enableAutoBackup: boolean;
  backupInterval: number;
  maintenanceMode: boolean;
}

export function SettingsManager() {
  const [settings, setSettings] = useState<SystemSettings>({
    siteName: 'نظام إدارة المحافظ',
    siteDescription: 'نظام متكامل لإدارة المحافظ الإلكترونية والخطوط',
    defaultCommissionRate: 1,
    maxDailyTransactions: 100,
    enableNotifications: true,
    enableAutoBackup: false,
    backupInterval: 24,
    maintenanceMode: false
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    loadSettings();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSettings = async () => {
    try {
      const settingsRef = ref(database, 'systemSettings');
      const snapshot = await get(settingsRef);
      
      if (snapshot.exists()) {
        setSettings({ ...settings, ...snapshot.val() });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      showError('حدث خطأ أثناء تحميل الإعدادات');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = ref(database, 'systemSettings');
      await set(settingsRef, settings);
      showSuccess('تم حفظ الإعدادات بنجاح');
    } catch (error) {
      console.error('Error saving settings:', error);
      showError('حدث خطأ أثناء حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const exportData = async () => {
    const confirmed = await confirmAction(
      'تصدير البيانات',
      'هل تريد تصدير جميع بيانات النظام؟',
      'تصدير'
    );
    
    if (!confirmed) return;

    try {
      // Get all data
      const dataRef = ref(database);
      const snapshot = await get(dataRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `wallet-system-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showSuccess('تم تصدير البيانات بنجاح');
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      showError('حدث خطأ أثناء تصدير البيانات');
    }
  };

  const clearAllData = async () => {
    const confirmed = await confirmAction(
      'حذف جميع البيانات',
      'تحذير: سيتم حذف جميع البيانات نهائياً! هذا الإجراء لا يمكن التراجع عنه.',
      'حذف نهائي'
    );
    
    if (!confirmed) return;

    // Double confirmation
    const doubleConfirmed = await confirmAction(
      'تأكيد نهائي',
      'هذا تأكيد نهائي. سيتم حذف جميع المحافظ والخطوط والعمليات.',
      'حذف الكل'
    );
    
    if (!doubleConfirmed) return;

    try {
      // Clear all data except users and auth
      await set(ref(database, 'wallets'), null);
      await set(ref(database, 'lines'), null);
      await set(ref(database, 'transactions'), null);
      await set(ref(database, 'transactionRequests'), null);
      await set(ref(database, 'commissionRules'), null);
      
      showSuccess('تم حذف جميع البيانات بنجاح');
    } catch (error) {
      console.error('Error clearing data:', error);
      showError('حدث خطأ أثناء حذف البيانات');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">إعدادات النظام</h2>
        <button
          onClick={saveSettings}
          disabled={saving}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
        >
          {saving ? (
            <RefreshCw className="h-4 w-4 animate-spin ml-2" />
          ) : (
            <Save className="h-4 w-4 ml-2" />
          )}
          {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 rtl:space-x-reverse px-6">
            {[
              { id: 'general', name: 'عام', icon: Settings },
              { id: 'security', name: 'الأمان', icon: Shield },
              { id: 'notifications', name: 'الإشعارات', icon: Bell },
              { id: 'commission', name: 'العمولات', icon: Calculator },
              { id: 'customFields', name: 'الحقول المخصصة', icon: Type },
              { id: 'shortUrls', name: 'الروابط القصيرة', icon: Link2 },
              { id: 'data', name: 'البيانات', icon: Database }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4 ml-2" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  اسم الموقع
                </label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({...settings, siteName: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  dir="rtl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  وصف الموقع
                </label>
                <textarea
                  value={settings.siteDescription}
                  onChange={(e) => setSettings({...settings, siteDescription: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  dir="rtl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  معدل العمولة الافتراضي (%)
                </label>
                <input
                  type="number"
                  value={settings.defaultCommissionRate}
                  onChange={(e) => setSettings({...settings, defaultCommissionRate: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الحد الأقصى للعمليات اليومية
                </label>
                <input
                  type="number"
                  value={settings.maxDailyTransactions}
                  onChange={(e) => setSettings({...settings, maxDailyTransactions: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                />
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">وضع الصيانة</h3>
                  <p className="text-sm text-gray-500">تعطيل الوصول للمستخدمين العاديين</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) => setSettings({...settings, maintenanceMode: e.target.checked})}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Shield className="h-5 w-5 text-yellow-600 ml-2" />
                  <div>
                    <h4 className="font-medium text-yellow-800">معلومات الأمان</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      يمكن للمديرين فقط الوصول للنظام عند تفعيل وضع الصيانة
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">تفعيل الإشعارات</h3>
                  <p className="text-sm text-gray-500">إرسال إشعارات للمستخدمين</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.enableNotifications}
                    onChange={(e) => setSettings({...settings, enableNotifications: e.target.checked})}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">النسخ الاحتياطي التلقائي</h3>
                  <p className="text-sm text-gray-500">إنشاء نسخ احتياطية تلقائياً</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.enableAutoBackup}
                    onChange={(e) => setSettings({...settings, enableAutoBackup: e.target.checked})}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {settings.enableAutoBackup && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    فترة النسخ الاحتياطي (ساعة)
                  </label>
                  <input
                    type="number"
                    value={settings.backupInterval}
                    onChange={(e) => setSettings({...settings, backupInterval: Number(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="1"
                    max="168"
                  />
                </div>
              )}
            </div>
          )}

          {/* Commission Management */}
          {activeTab === 'commission' && (
            <CommissionManager />
          )}

          {/* Custom Fields Management */}
          {activeTab === 'customFields' && (
            <CustomFieldsSettings />
          )}

          {/* Short URLs Management */}
          {activeTab === 'shortUrls' && (
            <ShortUrlManager />
          )}

          {/* Data Management */}
          {activeTab === 'data' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={exportData}
                  className="flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="h-5 w-5 ml-2" />
                  تصدير البيانات
                </button>

                <button
                  onClick={clearAllData}
                  className="flex items-center justify-center px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="h-5 w-5 ml-2" />
                  حذف جميع البيانات
                </button>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Trash2 className="h-5 w-5 text-red-600 ml-2" />
                  <div>
                    <h4 className="font-medium text-red-800">تحذير</h4>
                    <p className="text-sm text-red-700 mt-1">
                      حذف البيانات إجراء نهائي ولا يمكن التراجع عنه. تأكد من إنشاء نسخة احتياطية أولاً.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { 
  Wallet as WalletIcon, 
  Phone, 
  TrendingUp, 
  Users,
  Calendar,
  DollarSign
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { StatCard } from './StatCard';
import { useStatistics } from '../../hooks/useStatistics';

export function AdminDashboard() {
  const [pendingRequests, setPendingRequests] = useState(0);
  const { dashboardStats, loading: statsLoading } = useStatistics();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingRequests();
  }, []);

  const loadPendingRequests = async () => {
    try {
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      let pending = 0;

      if (requestsSnapshot.exists()) {
        const requests = Object.values(requestsSnapshot.val()) as Array<{ status: string }>;
        pending = requests.filter((req) => req.status === 'pending').length;
      }

      setPendingRequests(pending);
    } catch (error) {
      console.error('Error loading pending requests:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || statsLoading || !dashboardStats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">لوحة التحكم الرئيسية</h2>
        <p className="text-gray-600">نظرة عامة على نشاط النظام</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <StatCard
          title="إجمالي المحافظ"
          value={dashboardStats.walletCount}
          icon={WalletIcon}
          color="blue"
        />
        
        <StatCard
          title="إجمالي الخطوط"
          value={dashboardStats.lineCount}
          icon={Phone}
          color="green"
        />
        
        <StatCard
          title="عمليات اليوم"
          value={dashboardStats.todayStats.transactionCount}
          icon={Calendar}
          color="purple"
        />
        
        <StatCard
          title="عمليات الشهر"
          value={dashboardStats.monthlyStats.transactionCount}
          icon={TrendingUp}
          color="orange"
        />
        
        <StatCard
          title="الطلبات المعلقة"
          value={pendingRequests}
          icon={Users}
          color="red"
          highlight={pendingRequests > 0}
        />
        
        <StatCard
          title="إجمالي المبالغ"
          value={`${dashboardStats.totalCurrentBalance.toLocaleString('ar-EG')} ج.م`}
          icon={DollarSign}
          color="indigo"
        />
      </div>

      {/* Balance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-sm border border-blue-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700">الرصيد الافتتاحي الكلي</span>
            <DollarSign className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-900">
            {dashboardStats.totalOpeningBalance.toLocaleString('ar-EG')} ج.م
          </p>
          <p className="text-xs text-blue-600 mt-2">للمحافظ والخطوط</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow-sm border border-green-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-700">إجمالي الإيداعات</span>
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          <p className="text-2xl font-bold text-green-900">
            {dashboardStats.totalDeposits.toLocaleString('ar-EG')} ج.م
          </p>
          <p className="text-xs text-green-600 mt-2">العمليات المودعة</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl shadow-sm border border-orange-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-700">إجمالي السحوبات</span>
            <TrendingUp className="h-5 w-5 text-orange-600 rotate-180" />
          </div>
          <p className="text-2xl font-bold text-orange-900">
            {dashboardStats.totalWithdrawals.toLocaleString('ar-EG')} ج.م
          </p>
          <p className="text-xs text-orange-600 mt-2">العمليات المسحوبة</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">النشاط الأخير</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-gray-700">النظام جاهز للاستخدام</span>
            </div>
            <span className="text-xs text-gray-500">الآن</span>
          </div>
          
          {dashboardStats.todayStats.transactionCount > 0 && (
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-700">
                  {dashboardStats.todayStats.transactionCount} عملية اليوم
                </span>
              </div>
              <span className="text-xs text-gray-500">جديد</span>
            </div>
          )}

          {pendingRequests > 0 && (
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span className="text-sm text-gray-700">
                  {pendingRequests} طلب في انتظار الموافقة
                </span>
              </div>
              <span className="text-xs text-gray-500">جديد</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
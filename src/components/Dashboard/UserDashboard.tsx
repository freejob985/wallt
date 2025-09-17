import React, { useState, useEffect } from 'react';
import { 
  Wallet as WalletIcon, 
  Phone, 
  ArrowUpDown, 
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { StatCard } from './StatCard';
import { useAuth } from '../../contexts/AuthContext';

export function UserDashboard() {
  const { userData } = useAuth();
  const [stats, setStats] = useState({
    totalWallets: 0,
    totalLines: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    totalRequests: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [userData]);

  const loadStats = async () => {
    if (!userData) return;
    
    try {
      // Load wallets count
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      const walletsCount = walletsSnapshot.exists() ? Object.keys(walletsSnapshot.val()).length : 0;

      // Load lines count
      const linesRef = ref(database, 'lines');
      const linesSnapshot = await get(linesRef);
      const linesCount = linesSnapshot.exists() ? Object.keys(linesSnapshot.val()).length : 0;

      // Load user requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      let pendingRequests = 0;
      let approvedRequests = 0;
      let rejectedRequests = 0;
      let totalRequests = 0;

      if (requestsSnapshot.exists()) {
        const requests = Object.values(requestsSnapshot.val());
        const userRequests = requests.filter((req: any) => req.userId === userData.id);
        
        totalRequests = userRequests.length;
        pendingRequests = userRequests.filter((req: any) => req.status === 'pending').length;
        approvedRequests = userRequests.filter((req: any) => req.status === 'approved').length;
        rejectedRequests = userRequests.filter((req: any) => req.status === 'rejected').length;
      }

      setStats({
        totalWallets: walletsCount,
        totalLines: linesCount,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        totalRequests
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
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
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">مرحباً {userData?.username}</h2>
        <p className="text-gray-600">نظرة عامة على حسابك وطلباتك</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <StatCard
          title="المحافظ المتاحة"
          value={stats.totalWallets}
          icon={WalletIcon}
          color="blue"
        />
        
        <StatCard
          title="الخطوط المتاحة"
          value={stats.totalLines}
          icon={Phone}
          color="green"
        />
        
        <StatCard
          title="الطلبات المعلقة"
          value={stats.pendingRequests}
          icon={Clock}
          color="orange"
          highlight={stats.pendingRequests > 0}
        />
        
        <StatCard
          title="الطلبات المقبولة"
          value={stats.approvedRequests}
          icon={CheckCircle}
          color="green"
        />
        
        <StatCard
          title="الطلبات المرفوضة"
          value={stats.rejectedRequests}
          icon={XCircle}
          color="red"
        />
        
        <StatCard
          title="إجمالي الطلبات"
          value={stats.totalRequests}
          icon={TrendingUp}
          color="purple"
        />
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">النشاط الأخير</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-gray-700">تم تسجيل الدخول بنجاح</span>
            </div>
            <span className="text-xs text-gray-500">الآن</span>
          </div>
          
          {stats.pendingRequests > 0 && (
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span className="text-sm text-gray-700">
                  لديك {stats.pendingRequests} طلب في انتظار الموافقة
                </span>
              </div>
              <span className="text-xs text-gray-500">جديد</span>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">إجراءات سريعة</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button className="p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors text-right">
            <ArrowUpDown className="h-8 w-8 text-blue-600 mb-2" />
            <div className="font-medium text-gray-900">طلب جديد</div>
            <div className="text-sm text-gray-600">إرسال طلب سحب أو إيداع</div>
          </button>
          
          <button className="p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors text-right">
            <CheckCircle className="h-8 w-8 text-green-600 mb-2" />
            <div className="font-medium text-gray-900">الطلبات المقبولة</div>
            <div className="text-sm text-gray-600">عرض الطلبات المقبولة</div>
          </button>
          
          <button className="p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors text-right">
            <TrendingUp className="h-8 w-8 text-purple-600 mb-2" />
            <div className="font-medium text-gray-900">الإحصائيات</div>
            <div className="text-sm text-gray-600">عرض إحصائياتك</div>
          </button>
        </div>
      </div>
    </div>
  );
}
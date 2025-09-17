import React, { useState, useEffect } from 'react';
import { 
  Wallet as WalletIcon, 
  Phone, 
  ArrowUpDown, 
  TrendingUp, 
  Users,
  Calendar,
  DollarSign
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { StatCard } from './StatCard';

export function AdminDashboard() {
  const [stats, setStats] = useState({
    totalWallets: 0,
    totalLines: 0,
    todayTransactions: 0,
    monthlyTransactions: 0,
    pendingRequests: 0,
    totalAmount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // Load wallets count
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      const walletsCount = walletsSnapshot.exists() ? Object.keys(walletsSnapshot.val()).length : 0;

      // Load lines count
      const linesRef = ref(database, 'lines');
      const linesSnapshot = await get(linesRef);
      const linesCount = linesSnapshot.exists() ? Object.keys(linesSnapshot.val()).length : 0;

      // Load transactions
      const transactionsRef = ref(database, 'transactions');
      const transactionsSnapshot = await get(transactionsRef);
      let todayTransactions = 0;
      let monthlyTransactions = 0;
      let totalAmount = 0;

      if (transactionsSnapshot.exists()) {
        const transactions = Object.values(transactionsSnapshot.val());
        const today = new Date().toDateString();
        const thisMonth = new Date().getMonth();
        const thisYear = new Date().getFullYear();

        transactions.forEach((transaction: any) => {
          const transactionDate = new Date(transaction.createdAt);
          totalAmount += transaction.amount;

          if (transactionDate.toDateString() === today) {
            todayTransactions++;
          }

          if (transactionDate.getMonth() === thisMonth && transactionDate.getFullYear() === thisYear) {
            monthlyTransactions++;
          }
        });
      }

      // Load pending requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      let pendingRequests = 0;

      if (requestsSnapshot.exists()) {
        const requests = Object.values(requestsSnapshot.val());
        pendingRequests = requests.filter((req: any) => req.status === 'pending').length;
      }

      setStats({
        totalWallets: walletsCount,
        totalLines: linesCount,
        todayTransactions,
        monthlyTransactions,
        pendingRequests,
        totalAmount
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">لوحة التحكم الرئيسية</h2>
        <p className="text-gray-600">نظرة عامة على نشاط النظام</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <StatCard
          title="إجمالي المحافظ"
          value={stats.totalWallets}
          icon={WalletIcon}
          color="blue"
        />
        
        <StatCard
          title="إجمالي الخطوط"
          value={stats.totalLines}
          icon={Phone}
          color="green"
        />
        
        <StatCard
          title="عمليات اليوم"
          value={stats.todayTransactions}
          icon={Calendar}
          color="purple"
        />
        
        <StatCard
          title="عمليات الشهر"
          value={stats.monthlyTransactions}
          icon={TrendingUp}
          color="orange"
        />
        
        <StatCard
          title="الطلبات المعلقة"
          value={stats.pendingRequests}
          icon={Users}
          color="red"
          highlight={stats.pendingRequests > 0}
        />
        
        <StatCard
          title="إجمالي المبالغ"
          value={`${stats.totalAmount.toLocaleString('ar-EG')} ج.م`}
          icon={DollarSign}
          color="indigo"
        />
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
        </div>
      </div>
    </div>
  );
}
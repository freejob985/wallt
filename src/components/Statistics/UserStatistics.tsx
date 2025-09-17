import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  BarChart3,
  Clock,
  CheckCircle,
  XCircle,
  ArrowUpDown
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { TransactionRequest, Transaction, Line, Wallet } from '../../types';
import { StatCard } from '../Dashboard/StatCard';
import { formatCurrency, isDateToday, isDateThisMonth, isDateThisYear } from '../../utils/dateUtils';

export function UserStatistics() {
  const { userData } = useAuth();
  const [requests, setRequests] = useState<TransactionRequest[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'month' | 'year' | 'all'>('month');

  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    totalRequestAmount: 0,
    withdrawRequests: 0,
    depositRequests: 0,
    withdrawAmount: 0,
    depositAmount: 0,
    averageRequestAmount: 0,
    successRate: 0
  });

  useEffect(() => {
    loadData();
  }, [userData]);

  useEffect(() => {
    calculateStats();
  }, [requests, transactions, selectedPeriod]);

  const loadData = async () => {
    if (!userData) return;
    
    try {
      // Load user's requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      if (requestsSnapshot.exists()) {
        const requestsData = requestsSnapshot.val();
        const requestsList = Object.keys(requestsData)
          .map(key => ({ ...requestsData[key], id: key }))
          .filter(req => req.userId === userData.id);
        setRequests(requestsList);
      }

      // Load all transactions (for reference)
      const transactionsRef = ref(database, 'transactions');
      const transactionsSnapshot = await get(transactionsRef);
      if (transactionsSnapshot.exists()) {
        const transactionsData = transactionsSnapshot.val();
        const transactionsList = Object.keys(transactionsData).map(key => ({
          ...transactionsData[key],
          id: key
        }));
        setTransactions(transactionsList);
      }

      // Load lines
      const linesRef = ref(database, 'lines');
      const linesSnapshot = await get(linesRef);
      if (linesSnapshot.exists()) {
        const linesData = linesSnapshot.val();
        const linesList = Object.keys(linesData).map(key => ({
          ...linesData[key],
          id: key
        }));
        setLines(linesList);
      }

      // Load wallets
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      if (walletsSnapshot.exists()) {
        const walletsData = walletsSnapshot.val();
        const walletsList = Object.keys(walletsData).map(key => ({
          ...walletsData[key],
          id: key
        }));
        setWallets(walletsList);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    let filteredRequests = requests;

    // Filter by period
    switch (selectedPeriod) {
      case 'today':
        filteredRequests = requests.filter(r => isDateToday(r.createdAt));
        break;
      case 'month':
        filteredRequests = requests.filter(r => isDateThisMonth(r.createdAt));
        break;
      case 'year':
        filteredRequests = requests.filter(r => isDateThisYear(r.createdAt));
        break;
      case 'all':
      default:
        filteredRequests = requests;
        break;
    }

    const totalRequests = filteredRequests.length;
    const pendingRequests = filteredRequests.filter(r => r.status === 'pending').length;
    const approvedRequests = filteredRequests.filter(r => r.status === 'approved').length;
    const rejectedRequests = filteredRequests.filter(r => r.status === 'rejected').length;
    
    const totalRequestAmount = filteredRequests.reduce((sum, r) => sum + r.amount, 0);
    
    const withdrawRequests = filteredRequests.filter(r => r.type === 'withdraw');
    const depositRequests = filteredRequests.filter(r => r.type === 'deposit');
    
    const withdrawAmount = withdrawRequests.reduce((sum, r) => sum + r.amount, 0);
    const depositAmount = depositRequests.reduce((sum, r) => sum + r.amount, 0);
    
    const averageRequestAmount = totalRequests > 0 ? totalRequestAmount / totalRequests : 0;
    const successRate = totalRequests > 0 ? (approvedRequests / totalRequests) * 100 : 0;

    setStats({
      totalRequests,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      totalRequestAmount,
      withdrawRequests: withdrawRequests.length,
      depositRequests: depositRequests.length,
      withdrawAmount,
      depositAmount,
      averageRequestAmount,
      successRate
    });
  };

  const getPeriodText = () => {
    switch (selectedPeriod) {
      case 'today':
        return 'اليوم';
      case 'month':
        return 'هذا الشهر';
      case 'year':
        return 'هذا العام';
      case 'all':
        return 'جميع الفترات';
      default:
        return '';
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">إحصائياتي</h2>
        
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">الفترة:</span>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="today">اليوم</option>
            <option value="month">هذا الشهر</option>
            <option value="year">هذا العام</option>
            <option value="all">جميع الفترات</option>
          </select>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={`إجمالي الطلبات - ${getPeriodText()}`}
          value={stats.totalRequests}
          icon={ArrowUpDown}
          color="blue"
        />
        
        <StatCard
          title={`الطلبات المعلقة - ${getPeriodText()}`}
          value={stats.pendingRequests}
          icon={Clock}
          color="orange"
          highlight={stats.pendingRequests > 0}
        />
        
        <StatCard
          title={`الطلبات المقبولة - ${getPeriodText()}`}
          value={stats.approvedRequests}
          icon={CheckCircle}
          color="green"
        />
        
        <StatCard
          title={`الطلبات المرفوضة - ${getPeriodText()}`}
          value={stats.rejectedRequests}
          icon={XCircle}
          color="red"
        />
      </div>

      {/* Financial Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title={`إجمالي المبالغ - ${getPeriodText()}`}
          value={formatCurrency(stats.totalRequestAmount)}
          icon={DollarSign}
          color="purple"
        />
        
        <StatCard
          title={`متوسط الطلب - ${getPeriodText()}`}
          value={formatCurrency(stats.averageRequestAmount)}
          icon={BarChart3}
          color="indigo"
        />
        
        <StatCard
          title={`معدل النجاح - ${getPeriodText()}`}
          value={`${stats.successRate.toFixed(1)}%`}
          icon={TrendingUp}
          color="green"
        />
      </div>

      {/* Request Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">طلبات السحب والإيداع</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 rounded-full ml-2"></div>
                <span className="text-gray-700">طلبات السحب</span>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900">{stats.withdrawRequests}</div>
                <div className="text-sm text-gray-500">{formatCurrency(stats.withdrawAmount)}</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-500 rounded-full ml-2"></div>
                <span className="text-gray-700">طلبات الإيداع</span>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900">{stats.depositRequests}</div>
                <div className="text-sm text-gray-500">{formatCurrency(stats.depositAmount)}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">حالة الطلبات</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-yellow-500 rounded-full ml-2"></div>
                <span className="text-gray-700">في الانتظار</span>
              </div>
              <div className="font-bold text-gray-900">{stats.pendingRequests}</div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-500 rounded-full ml-2"></div>
                <span className="text-gray-700">مقبولة</span>
              </div>
              <div className="font-bold text-gray-900">{stats.approvedRequests}</div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 rounded-full ml-2"></div>
                <span className="text-gray-700">مرفوضة</span>
              </div>
              <div className="font-bold text-gray-900">{stats.rejectedRequests}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl shadow-sm text-white p-6">
        <h3 className="text-xl font-bold mb-4">ملخص نشاطي - {getPeriodText()}</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold">{stats.totalRequests}</div>
            <div className="text-blue-100">إجمالي الطلبات</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRequestAmount)}</div>
            <div className="text-blue-100">إجمالي المبالغ</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</div>
            <div className="text-blue-100">معدل النجاح</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{stats.pendingRequests}</div>
            <div className="text-blue-100">طلبات معلقة</div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  BarChart3,
  PieChart,
  Activity,
  Users,
  Phone
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Transaction, Line, Wallet } from '../../types';
import { StatCard } from '../Dashboard/StatCard';
import { formatCurrency } from '../../utils/dateUtils';
import { isDateToday, isDateThisMonth, isDateThisYear } from '../../utils/dateUtils';

export function StatisticsManager() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'month' | 'year' | 'all'>('month');

  const [stats, setStats] = useState({
    totalTransactions: 0,
    totalAmount: 0,
    totalCommission: 0,
    withdrawCount: 0,
    depositCount: 0,
    withdrawAmount: 0,
    depositAmount: 0,
    deliveredCount: 0,
    pendingCount: 0,
    averageTransaction: 0,
    topWallet: '',
    topLine: '',
    dailyAverage: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [transactions, lines, wallets, selectedPeriod]);

  const loadData = async () => {
    try {
      // Load transactions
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
    let filteredTransactions = transactions;

    // Filter by period
    switch (selectedPeriod) {
      case 'today':
        filteredTransactions = transactions.filter(t => isDateToday(t.createdAt));
        break;
      case 'month':
        filteredTransactions = transactions.filter(t => isDateThisMonth(t.createdAt));
        break;
      case 'year':
        filteredTransactions = transactions.filter(t => isDateThisYear(t.createdAt));
        break;
      case 'all':
      default:
        filteredTransactions = transactions;
        break;
    }

    const totalTransactions = filteredTransactions.length;
    const totalAmount = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalCommission = filteredTransactions.reduce((sum, t) => sum + t.commission, 0);
    
    const withdrawTransactions = filteredTransactions.filter(t => t.type === 'withdraw');
    const depositTransactions = filteredTransactions.filter(t => t.type === 'deposit');
    
    const withdrawCount = withdrawTransactions.length;
    const depositCount = depositTransactions.length;
    const withdrawAmount = withdrawTransactions.reduce((sum, t) => sum + t.amount, 0);
    const depositAmount = depositTransactions.reduce((sum, t) => sum + t.amount, 0);
    
    const deliveredCount = filteredTransactions.filter(t => t.deliveryStatus === 'delivered').length;
    const pendingCount = filteredTransactions.filter(t => t.deliveryStatus === 'pending').length;
    
    const averageTransaction = totalTransactions > 0 ? totalAmount / totalTransactions : 0;

    // Calculate top wallet and line
    const walletStats: Record<string, number> = {};
    const lineStats: Record<string, number> = {};

    filteredTransactions.forEach(transaction => {
      const line = lines.find(l => l.id === transaction.lineId);
      if (line) {
        const wallet = wallets.find(w => w.id === line.walletId);
        if (wallet) {
          walletStats[wallet.name] = (walletStats[wallet.name] || 0) + 1;
        }
        lineStats[line.phoneNumber] = (lineStats[line.phoneNumber] || 0) + 1;
      }
    });

    const topWallet = Object.keys(walletStats).reduce((a, b) => 
      walletStats[a] > walletStats[b] ? a : b, ''
    );
    
    const topLine = Object.keys(lineStats).reduce((a, b) => 
      lineStats[a] > lineStats[b] ? a : b, ''
    );

    // Calculate daily average
    const days = selectedPeriod === 'today' ? 1 : 
                 selectedPeriod === 'month' ? 30 : 
                 selectedPeriod === 'year' ? 365 : 
                 Math.max(1, Math.ceil((Date.now() - new Date(transactions[0]?.createdAt || Date.now()).getTime()) / (1000 * 60 * 60 * 24)));
    
    const dailyAverage = totalTransactions / days;

    setStats({
      totalTransactions,
      totalAmount,
      totalCommission,
      withdrawCount,
      depositCount,
      withdrawAmount,
      depositAmount,
      deliveredCount,
      pendingCount,
      averageTransaction,
      topWallet,
      topLine,
      dailyAverage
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
        <h2 className="text-2xl font-bold text-gray-900">الإحصائيات</h2>
        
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
          title={`إجمالي العمليات - ${getPeriodText()}`}
          value={stats.totalTransactions}
          icon={Activity}
          color="blue"
        />
        
        <StatCard
          title={`إجمالي المبالغ - ${getPeriodText()}`}
          value={formatCurrency(stats.totalAmount)}
          icon={DollarSign}
          color="green"
        />
        
        <StatCard
          title={`إجمالي العمولات - ${getPeriodText()}`}
          value={formatCurrency(stats.totalCommission)}
          icon={TrendingUp}
          color="purple"
        />
        
        <StatCard
          title={`متوسط العملية - ${getPeriodText()}`}
          value={formatCurrency(stats.averageTransaction)}
          icon={BarChart3}
          color="orange"
        />
      </div>

      {/* Transaction Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">عمليات السحب والإيداع</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 rounded-full ml-2"></div>
                <span className="text-gray-700">عمليات السحب</span>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900">{stats.withdrawCount}</div>
                <div className="text-sm text-gray-500">{formatCurrency(stats.withdrawAmount)}</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-500 rounded-full ml-2"></div>
                <span className="text-gray-700">عمليات الإيداع</span>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900">{stats.depositCount}</div>
                <div className="text-sm text-gray-500">{formatCurrency(stats.depositAmount)}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">حالة التسليم</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-500 rounded-full ml-2"></div>
                <span className="text-gray-700">تم التسليم</span>
              </div>
              <div className="font-bold text-gray-900">{stats.deliveredCount}</div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-yellow-500 rounded-full ml-2"></div>
                <span className="text-gray-700">لم يتم التسليم</span>
              </div>
              <div className="font-bold text-gray-900">{stats.pendingCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">أكثر المحافظ نشاطاً</h3>
          <div className="flex items-center">
            <PieChart className="h-8 w-8 text-blue-600 ml-3" />
            <div>
              <div className="font-bold text-gray-900">{stats.topWallet || 'لا توجد بيانات'}</div>
              <div className="text-sm text-gray-500">المحفظة الأكثر استخداماً</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">أكثر الخطوط نشاطاً</h3>
          <div className="flex items-center">
            <Phone className="h-8 w-8 text-green-600 ml-3" />
            <div>
              <div className="font-bold text-gray-900">{stats.topLine || 'لا توجد بيانات'}</div>
              <div className="text-sm text-gray-500">الخط الأكثر استخداماً</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">المتوسط اليومي</h3>
          <div className="flex items-center">
            <Calendar className="h-8 w-8 text-purple-600 ml-3" />
            <div>
              <div className="font-bold text-gray-900">{stats.dailyAverage.toFixed(1)}</div>
              <div className="text-sm text-gray-500">عملية في اليوم</div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl shadow-sm text-white p-6">
        <h3 className="text-xl font-bold mb-4">ملخص الفترة - {getPeriodText()}</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold">{stats.totalTransactions}</div>
            <div className="text-blue-100">إجمالي العمليات</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</div>
            <div className="text-blue-100">إجمالي المبالغ</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalCommission)}</div>
            <div className="text-blue-100">إجمالي العمولات</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{((stats.deliveredCount / Math.max(stats.totalTransactions, 1)) * 100).toFixed(1)}%</div>
            <div className="text-blue-100">معدل التسليم</div>
          </div>
        </div>
      </div>
    </div>
  );
}
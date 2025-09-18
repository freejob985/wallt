import { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar,
  ArrowUp,
  ArrowDown,
  Activity,
  Target,
  Award
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { User, UserStatistics as UserStatsType, Transaction } from '../../types';
import { formatDate, formatCurrency } from '../../utils/dateUtils';

export function UserStatistics() {
  const [users, setUsers] = useState<User[]>([]);
  const [userStats, setUserStats] = useState<Record<string, UserStatsType>>({});
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load users
      const usersRef = ref(database, 'users');
      const usersSnapshot = await get(usersRef);
      if (usersSnapshot.exists()) {
        const usersData = usersSnapshot.val();
        const usersList = Object.keys(usersData).map(key => ({
          ...usersData[key],
          id: key
        }));
        setUsers(usersList);
      }

      // Load user statistics
      const statsRef = ref(database, 'userStatistics');
      const statsSnapshot = await get(statsRef);
      if (statsSnapshot.exists()) {
        setUserStats(statsSnapshot.val());
      }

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
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredTransactions = useCallback(() => {
    const now = new Date();
    const filterDate = new Date();
    
    switch (selectedPeriod) {
      case 'week':
        filterDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        filterDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        filterDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    return transactions.filter(t => new Date(t.createdAt) >= filterDate);
  }, [transactions, selectedPeriod]);

  const getOverallStats = useCallback(() => {
    const filteredTransactions = getFilteredTransactions();
    const activeUsers = users.filter(u => u.isActive && !u.isBlocked);
    const blockedUsers = users.filter(u => u.isBlocked);
    const adminUsers = users.filter(u => u.role === 'admin');
    const regularUsers = users.filter(u => u.role === 'user');
    
    const totalAmount = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalDeposits = filteredTransactions
      .filter(t => t.type === 'deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalWithdrawals = filteredTransactions
      .filter(t => t.type === 'withdraw')
      .reduce((sum, t) => sum + t.amount, 0);
    
    return {
      totalUsers: users.length,
      activeUsers: activeUsers.length,
      blockedUsers: blockedUsers.length,
      adminUsers: adminUsers.length,
      regularUsers: regularUsers.length,
      totalTransactions: filteredTransactions.length,
      totalAmount,
      totalDeposits,
      totalWithdrawals,
      averageTransactionAmount: filteredTransactions.length > 0 ? totalAmount / filteredTransactions.length : 0
    };
  }, [users, getFilteredTransactions]);

  const getUserStats = (userId: string) => {
    const userTransactions = transactions.filter(t => t.createdBy === userId);
    const totalAmount = userTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalDeposits = userTransactions
      .filter(t => t.type === 'deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalWithdrawals = userTransactions
      .filter(t => t.type === 'withdraw')
      .reduce((sum, t) => sum + t.amount, 0);
    
    return {
      totalTransactions: userTransactions.length,
      totalAmount,
      totalDeposits,
      totalWithdrawals,
      lastTransactionAt: userTransactions.length > 0 
        ? userTransactions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt
        : undefined
    };
  };

  const getTopUsers = useCallback(() => {
    return users
      .map(user => {
        const stats = getUserStats(user.id);
        return {
          userId: user.id,
          user,
          ...stats
        };
      })
      .sort((a, b) => b.totalTransactions - a.totalTransactions)
      .slice(0, 10);
  }, [users, transactions, getUserStats]);

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = getOverallStats();
  const topUsers = getTopUsers();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <BarChart3 className="h-8 w-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">إحصائيات المستخدمين</h2>
            <p className="text-sm text-gray-500">نظرة شاملة على نشاط المستخدمين</p>
          </div>
        </div>
        
        {/* Period Selector */}
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Calendar className="h-5 w-5 text-gray-400" />
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as 'week' | 'month' | 'year')}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="week">آخر أسبوع</option>
            <option value="month">آخر شهر</option>
            <option value="year">آخر سنة</option>
          </select>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي المستخدمين</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 font-medium">
              {stats.activeUsers} نشط
            </span>
            <span className="text-gray-300 mx-2">•</span>
            <span className="text-red-600 font-medium">
              {stats.blockedUsers} محظور
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي العمليات</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalTransactions}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <Activity className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 font-medium">
              {stats.totalDeposits.toLocaleString()} إيداع
            </span>
            <span className="text-gray-300 mx-2">•</span>
            <span className="text-red-600 font-medium">
              {stats.totalWithdrawals.toLocaleString()} سحب
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي المبلغ</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalAmount)}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <DollarSign className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-600">
              متوسط: {formatCurrency(stats.averageTransactionAmount)}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">المديرين</p>
              <p className="text-3xl font-bold text-gray-900">{stats.adminUsers}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <Award className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-600">
              {stats.regularUsers} مستخدم عادي
            </span>
          </div>
        </div>
      </div>

      {/* Top Users */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <TrendingUp className="h-6 w-6 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">أكثر المستخدمين نشاطاً</h3>
          </div>
        </div>
        
        <div className="p-6">
          {topUsers.length > 0 ? (
            <div className="space-y-4">
              {topUsers.map((userData, index) => (
                <div key={userData.userId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-bold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{userData.user.username}</div>
                      <div className="text-sm text-gray-500">{userData.user.mobile}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="font-bold text-gray-900">{userData.totalTransactions} عملية</div>
                    <div className="text-sm text-gray-500">
                      {formatCurrency(userData.totalAmount)} إجمالي
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm text-green-600">
                      {formatCurrency(userData.totalDeposits)} إيداع
                    </div>
                    <div className="text-sm text-red-600">
                      {formatCurrency(userData.totalWithdrawals)} سحب
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              لا توجد بيانات متاحة
            </div>
          )}
        </div>
      </div>

      {/* User Activity Chart */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center space-x-2 rtl:space-x-reverse mb-6">
          <BarChart3 className="h-6 w-6 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">نشاط المستخدمين</h3>
        </div>
        
        <div className="h-64">
          {topUsers.length > 0 ? (
            <div className="flex items-end justify-between h-full space-x-2 rtl:space-x-reverse">
              {topUsers.slice(0, 8).map((userData, index) => {
                const maxTransactions = Math.max(...topUsers.map(u => u.totalTransactions));
                const height = maxTransactions > 0 ? (userData.totalTransactions / maxTransactions) * 200 : 0;
                
                return (
                  <div key={userData.userId} className="flex flex-col items-center flex-1">
                    <div className="w-full bg-blue-100 rounded-t-lg relative group">
                      <div 
                        className="bg-blue-500 rounded-t-lg transition-all duration-300 hover:bg-blue-600"
                        style={{ height: `${height}px` }}
                        title={`${userData.user.username}: ${userData.totalTransactions} عملية`}
                      />
                    </div>
                    <div className="mt-2 text-xs text-gray-600 text-center">
                      <div className="font-medium truncate max-w-16">{userData.user.username}</div>
                      <div className="text-blue-600 font-bold">{userData.totalTransactions}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-50 rounded-lg">
              <div className="text-center text-gray-500">
                <BarChart3 className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <p>لا توجد بيانات متاحة</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

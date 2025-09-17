import React, { useState, useEffect } from 'react';
import { 
  Wallet as WalletIcon, 
  Phone, 
  Eye, 
  Star,
  TrendingUp,
  Calendar,
  DollarSign
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Wallet, Line, Transaction } from '../../types';
import { formatCurrency, formatTimeAgo, isDateToday, isDateThisMonth } from '../../utils/dateUtils';

export function UserWalletView() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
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

  const getWalletStats = (walletId: string) => {
    const walletLines = lines.filter(l => l.walletId === walletId);
    const walletTransactions = transactions.filter(t => 
      walletLines.some(l => l.id === t.lineId)
    );

    const todayTransactions = walletTransactions.filter(t => isDateToday(t.createdAt)).length;
    const monthlyTransactions = walletTransactions.filter(t => isDateThisMonth(t.createdAt)).length;
    const totalAmount = walletTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalCommission = walletTransactions.reduce((sum, t) => sum + t.commission, 0);

    return {
      linesCount: walletLines.length,
      todayTransactions,
      monthlyTransactions,
      totalTransactions: walletTransactions.length,
      totalAmount,
      totalCommission
    };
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">المحافظ المتاحة</h2>
        <p className="text-gray-600">عرض جميع المحافظ والخطوط المتاحة في النظام</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wallets.map((wallet) => {
          const stats = getWalletStats(wallet.id);
          
          return (
            <div 
              key={wallet.id}
              className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-all duration-300"
              style={{ borderTopColor: wallet.color, borderTopWidth: '4px' }}
            >
              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div 
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
                      style={{ backgroundColor: wallet.color }}
                    >
                      {wallet.icon || '💳'}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{wallet.name}</h3>
                      {wallet.isDefault && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                          افتراضية
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <Eye className="h-5 w-5 text-gray-400" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-blue-50 rounded-lg p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Phone className="h-4 w-4 text-blue-600 ml-1" />
                    </div>
                    <div className="text-lg font-bold text-blue-600">{stats.linesCount}</div>
                    <div className="text-xs text-blue-600">خط</div>
                  </div>
                  
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                      <TrendingUp className="h-4 w-4 text-green-600 ml-1" />
                    </div>
                    <div className="text-lg font-bold text-green-600">{stats.totalTransactions}</div>
                    <div className="text-xs text-green-600">عملية</div>
                  </div>
                </div>

                {/* Today's Activity */}
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">عمليات اليوم:</span>
                    <span className="font-semibold text-gray-900">{stats.todayTransactions}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">عمليات الشهر:</span>
                    <span className="font-semibold text-gray-900">{stats.monthlyTransactions}</span>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">إجمالي المبالغ:</span>
                    <span className="font-semibold text-green-600">{formatCurrency(stats.totalAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">إجمالي العمولات:</span>
                    <span className="font-semibold text-blue-600">{formatCurrency(stats.totalCommission)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {wallets.length === 0 && (
        <div className="text-center py-12">
          <WalletIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد محافظ</h3>
          <p className="text-gray-500">لم يتم إضافة أي محافظ بعد</p>
        </div>
      )}
    </div>
  );
}
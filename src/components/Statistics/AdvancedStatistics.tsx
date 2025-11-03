import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Phone, DollarSign } from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Line, Wallet, Transaction } from '../../types';
import type { 
  WalletStatistics,
  DashboardStatistics 
} from '../../utils/statisticsUtils';
import { 
  calculateWalletStatistics,
  calculateDashboardStatistics
} from '../../utils/statisticsUtils';
import { BalanceStats } from '../Common/BalanceStats';

export function WalletStatistics() {
  const [walletStats, setWalletStats] = useState<WalletStatistics[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStatistics | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<WalletStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      // Load wallets
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      const wallets: Wallet[] = walletsSnapshot.exists()
        ? Object.keys(walletsSnapshot.val()).map(key => ({
            ...walletsSnapshot.val()[key],
            id: key
          }))
        : [];

      // Load lines
      const linesRef = ref(database, 'lines');
      const linesSnapshot = await get(linesRef);
      const lines: Line[] = linesSnapshot.exists()
        ? Object.keys(linesSnapshot.val()).map(key => ({
            ...linesSnapshot.val()[key],
            id: key
          }))
        : [];

      // Load transactions
      const transactionsRef = ref(database, 'transactions');
      const transactionsSnapshot = await get(transactionsRef);
      const transactions: Transaction[] = transactionsSnapshot.exists()
        ? Object.keys(transactionsSnapshot.val()).map(key => ({
            ...transactionsSnapshot.val()[key],
            id: key
          }))
        : [];

      // Calculate wallet statistics
      const walletsStatsList = wallets.map(wallet =>
        calculateWalletStatistics(wallet, lines, transactions)
      );
      setWalletStats(walletsStatsList);

      // Calculate dashboard statistics
      const dashboard = calculateDashboardStatistics(lines, wallets, transactions);
      setDashboardStats(dashboard);

      if (walletsStatsList.length > 0) {
        setSelectedWallet(walletsStatsList[0]);
      }
    } catch (error) {
      console.error('Error loading statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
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
      {/* Dashboard Overview */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">الإحصائيات الشاملة</h2>
        <p className="text-gray-600">نظرة عامة على جميع المحافظ والخطوط</p>
      </div>

      {dashboardStats && (
        <>
          {/* Overall Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">إجمالي المحافظ</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardStats.walletCount}</p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">إجمالي الخطوط</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardStats.lineCount}</p>
                </div>
                <Phone className="h-8 w-8 text-green-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">إجمالي العمليات</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalTransactions}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-purple-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 border-l-4 border-orange-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">إجمالي العمولات</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(dashboardStats.totalCommissions)}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-orange-500 opacity-20" />
              </div>
            </div>
          </div>

          {/* Overall Balance Stats */}
          <div className="bg-white rounded-lg shadow p-6 border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">إجمالي الأرصدة</h3>
            <BalanceStats
              openingBalance={dashboardStats.totalOpeningBalance}
              currentBalance={dashboardStats.totalCurrentBalance}
              totalDeposits={dashboardStats.totalDeposits}
              totalWithdrawals={dashboardStats.totalWithdrawals}
              totalCommissions={dashboardStats.totalCommissions}
            />
          </div>

          {/* Time-based Statistics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Today Stats */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-6 border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-4">إحصائيات اليوم</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-blue-700 text-sm">الإيداعات:</span>
                  <span className="font-semibold text-blue-900">{formatCurrency(dashboardStats.todayStats.deposits)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-blue-700 text-sm">السحوبات:</span>
                  <span className="font-semibold text-blue-900">{formatCurrency(dashboardStats.todayStats.withdrawals)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-blue-700 text-sm">العمولات:</span>
                  <span className="font-semibold text-blue-900">{formatCurrency(dashboardStats.todayStats.commissions)}</span>
                </div>
                <div className="border-t border-blue-300 pt-3 flex justify-between items-center">
                  <span className="text-blue-700 text-sm font-medium">العمليات:</span>
                  <span className="font-bold text-blue-900">{dashboardStats.todayStats.transactionCount}</span>
                </div>
              </div>
            </div>

            {/* Monthly Stats */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-6 border border-green-200">
              <h4 className="font-semibold text-green-900 mb-4">إحصائيات الشهر</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-green-700 text-sm">الإيداعات:</span>
                  <span className="font-semibold text-green-900">{formatCurrency(dashboardStats.monthlyStats.deposits)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-green-700 text-sm">السحوبات:</span>
                  <span className="font-semibold text-green-900">{formatCurrency(dashboardStats.monthlyStats.withdrawals)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-green-700 text-sm">العمولات:</span>
                  <span className="font-semibold text-green-900">{formatCurrency(dashboardStats.monthlyStats.commissions)}</span>
                </div>
                <div className="border-t border-green-300 pt-3 flex justify-between items-center">
                  <span className="text-green-700 text-sm font-medium">العمليات:</span>
                  <span className="font-bold text-green-900">{dashboardStats.monthlyStats.transactionCount}</span>
                </div>
              </div>
            </div>

            {/* Yearly Stats */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6 border border-purple-200">
              <h4 className="font-semibold text-purple-900 mb-4">إحصائيات السنة</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-purple-700 text-sm">الإيداعات:</span>
                  <span className="font-semibold text-purple-900">{formatCurrency(dashboardStats.yearlyStats.deposits)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-purple-700 text-sm">السحوبات:</span>
                  <span className="font-semibold text-purple-900">{formatCurrency(dashboardStats.yearlyStats.withdrawals)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-purple-700 text-sm">العمولات:</span>
                  <span className="font-semibold text-purple-900">{formatCurrency(dashboardStats.yearlyStats.commissions)}</span>
                </div>
                <div className="border-t border-purple-300 pt-3 flex justify-between items-center">
                  <span className="text-purple-700 text-sm font-medium">العمليات:</span>
                  <span className="font-bold text-purple-900">{dashboardStats.yearlyStats.transactionCount}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Wallet-specific Statistics */}
      {walletStats.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-gray-900 mt-8">إحصائيات المحافظ</h3>

          {/* Wallet selector */}
          <div className="flex flex-wrap gap-2">
            {walletStats.map(wallet => (
              <button
                key={wallet.walletId}
                onClick={() => setSelectedWallet(wallet)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  selectedWallet?.walletId === wallet.walletId
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 border hover:border-blue-300'
                }`}
              >
                {wallet.walletName}
              </button>
            ))}
          </div>

          {/* Selected Wallet Statistics */}
          {selectedWallet && (
            <div className="bg-white rounded-lg shadow p-6 border">
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedWallet.walletName}</h4>
                <p className="text-gray-600 text-sm">
                  {selectedWallet.lineCount} خطوط • {selectedWallet.totalTransactions} عملية
                </p>
              </div>

              <BalanceStats
                openingBalance={selectedWallet.openingBalance}
                currentBalance={selectedWallet.currentBalance}
                totalDeposits={selectedWallet.totalDeposits}
                totalWithdrawals={selectedWallet.totalWithdrawals}
                totalCommissions={selectedWallet.totalCommissions}
              />
            </div>
          )}

          {/* All Wallets Summary Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden border">
            <div className="p-6 border-b">
              <h4 className="text-lg font-semibold text-gray-900">ملخص جميع المحافظ</h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">المحفظة</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">الخطوط</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">الرصيد الافتتاحي</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">الرصيد الحالي</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">الإيداعات</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">السحوبات</th>
                    <th className="px-6 py-3 text-right font-semibold text-gray-900">العمليات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {walletStats.map(wallet => (
                    <tr
                      key={wallet.walletId}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedWallet(wallet)}
                    >
                      <td className="px-6 py-4 font-medium text-gray-900">{wallet.walletName}</td>
                      <td className="px-6 py-4 text-gray-600">{wallet.lineCount}</td>
                      <td className="px-6 py-4 text-gray-600">{formatCurrency(wallet.openingBalance)}</td>
                      <td className="px-6 py-4 font-semibold text-gray-900">{formatCurrency(wallet.currentBalance)}</td>
                      <td className="px-6 py-4 text-green-600">{formatCurrency(wallet.totalDeposits)}</td>
                      <td className="px-6 py-4 text-orange-600">{formatCurrency(wallet.totalWithdrawals)}</td>
                      <td className="px-6 py-4 text-blue-600">{wallet.totalTransactions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

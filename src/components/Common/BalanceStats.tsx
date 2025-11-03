import { TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface BalanceStatsProps {
  openingBalance: number;
  currentBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommissions: number;
}

export function BalanceStats({
  openingBalance,
  currentBalance,
  totalDeposits,
  totalWithdrawals,
  totalCommissions
}: BalanceStatsProps) {
  const balanceChange = currentBalance - openingBalance;
  const isPositive = balanceChange >= 0;
  const changePercentage = openingBalance > 0 ? ((balanceChange / openingBalance) * 100).toFixed(1) : '0';

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-4">
      {/* Opening and Current Balance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700">الرصيد الافتتاحي</span>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-900">{formatCurrency(openingBalance)}</div>
          <p className="text-xs text-blue-600 mt-1">الرصيد الأولي</p>
        </div>

        <div className={`rounded-lg p-4 border ${
          isPositive 
            ? 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
            : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-sm font-medium ${isPositive ? 'text-green-700' : 'text-red-700'}`}>
              الرصيد الحالي
            </span>
            {isPositive ? (
              <TrendingUp className={`h-4 w-4 ${isPositive ? 'text-green-600' : 'text-red-600'}`} />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
          </div>
          <div className={`text-2xl font-bold ${isPositive ? 'text-green-900' : 'text-red-900'}`}>
            {formatCurrency(currentBalance)}
          </div>
          <div className={`text-xs mt-1 flex items-center ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? '↑' : '↓'} {formatCurrency(Math.abs(balanceChange))} ({changePercentage}%)
          </div>
        </div>
      </div>

      {/* Deposits and Withdrawals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-700">إجمالي الإيداعات</span>
            <ArrowDownLeft className="h-4 w-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-green-900">{formatCurrency(totalDeposits)}</div>
          <p className="text-xs text-green-600 mt-1">المبالغ المودعة</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-700">إجمالي السحوبات</span>
            <ArrowUpRight className="h-4 w-4 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-orange-900">{formatCurrency(totalWithdrawals)}</div>
          <p className="text-xs text-orange-600 mt-1">المبالغ المسحوبة</p>
        </div>
      </div>

      {/* Commissions */}
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-purple-700">إجمالي العمولات</span>
          <DollarSign className="h-4 w-4 text-purple-600" />
        </div>
        <div className="text-2xl font-bold text-purple-900">{formatCurrency(totalCommissions)}</div>
        <p className="text-xs text-purple-600 mt-1">العمولات المحصلة</p>
      </div>
    </div>
  );
}

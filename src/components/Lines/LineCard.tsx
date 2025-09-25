import React from 'react';
import { Star, Edit, Trash2, Phone, User, CreditCard, AlertTriangle, Plus, TrendingUp, Zap, List } from 'lucide-react';
import { Line, Wallet } from '../../types';
import { formatCurrency, isNearLimit, hasExceededLimit } from '../../utils/commission';
import { isDateToday, formatTimeAgo } from '../../utils/dateUtils';
import { CustomFieldsDisplay } from '../Common';

interface LineCardProps {
  line: Line;
  wallet?: Wallet;
  statistics?: {
    todayTransactions: number;
    monthlyTransactions: number;
    yearlyTransactions: number;
    totalTransactions: number;
    currentDailyDeposit: number;
    currentDailyWithdraw: number;
    currentMonthlyDeposit: number;
    currentMonthlyWithdraw: number;
    currentBalance: number;
  };
  onEdit: () => void;
  onDelete: () => void;
  onToggleStar: () => void;
  onNewTransaction: () => void;
  onViewTransactions: () => void;
}

export function LineCard({ line, wallet, statistics, onEdit, onDelete, onToggleStar, onNewTransaction, onViewTransactions }: LineCardProps) {
  const stats = statistics || {
    todayTransactions: 0,
    monthlyTransactions: 0,
    yearlyTransactions: 0,
    totalTransactions: 0,
    currentDailyDeposit: 0,
    currentDailyWithdraw: 0,
    currentMonthlyDeposit: 0,
    currentMonthlyWithdraw: 0,
    currentBalance: line.openingBalance || 0
  };

  const depositLimitWarning = isNearLimit(stats.currentMonthlyDeposit, line.monthlyDepositLimit);
  const withdrawLimitWarning = isNearLimit(stats.currentMonthlyWithdraw, line.monthlyWithdrawLimit);
  const depositLimitExceeded = hasExceededLimit(stats.currentMonthlyDeposit, line.monthlyDepositLimit);
  const withdrawLimitExceeded = hasExceededLimit(stats.currentMonthlyWithdraw, line.monthlyWithdrawLimit);

  const hasLimitWarning = depositLimitWarning || withdrawLimitWarning || depositLimitExceeded || withdrawLimitExceeded;

  return (
    <div className={`bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border fade-in relative ${
      depositLimitExceeded || withdrawLimitExceeded ? 'ring-2 ring-red-200 bg-red-50' : ''
    }`}>
      {/* Limit exceeded indicator */}
      {(depositLimitExceeded || withdrawLimitExceeded) && (
        <div className="absolute top-2 left-2 z-10 bg-red-500 text-white p-1 rounded-full animate-pulse">
          <Zap className="h-4 w-4" />
        </div>
      )}
      
      {/* Header with wallet color */}
      <div 
        className={`h-3 ${depositLimitExceeded || withdrawLimitExceeded ? 'bg-red-500' : ''}`}
        style={{ backgroundColor: wallet?.color || '#6B7280' }}
      />
      
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: wallet?.color || '#6B7280' }}
            >
              {wallet?.icon || '💳'}
            </div>
            <div>
              <h3 className="font-bold text-gray-900 flex items-center">
                {line.phoneNumber}
                {line.isStarred && (
                  <Star className="h-4 w-4 text-yellow-500 fill-current mr-1" />
                )}
              </h3>
              <p className="text-sm text-gray-500">{wallet?.name}</p>
            </div>
          </div>
          
          <button
            onClick={onToggleStar}
            className={`p-2 rounded-full transition-colors ${
              line.isStarred
                ? 'text-yellow-500 hover:bg-yellow-50'
                : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            <Star className={`h-5 w-5 ${line.isStarred ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Owner Info */}
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <div className="flex items-center mb-2">
            <User className="h-4 w-4 text-gray-400 ml-2" />
            <span className="text-sm font-medium text-gray-700">بيانات المالك</span>
          </div>
          <div className="space-y-1 text-sm text-gray-600">
            <div>{line.owner.name}</div>
            <div>{line.owner.nationalId}</div>
            <div>{line.owner.mobile}</div>
          </div>
        </div>

        {/* Limits */}
        <div className="space-y-3 mb-4">
          <div>
            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
              <span>حد الإيداع اليومي</span>
              <span>{formatCurrency(line.dailyDepositLimit)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  depositLimitExceeded ? 'bg-red-500' : 
                  depositLimitWarning ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ 
                  width: `${Math.min((stats.currentDailyDeposit / line.dailyDepositLimit) * 100, 100)}%` 
                }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              مستخدم: {formatCurrency(stats.currentDailyDeposit)}
            </div>
          </div>
          
          <div>
            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
              <span>حد السحب اليومي</span>
              <span>{formatCurrency(line.dailyWithdrawLimit)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  withdrawLimitExceeded ? 'bg-red-500' : 
                  withdrawLimitWarning ? 'bg-yellow-500' : 'bg-red-400'
                }`}
                style={{ 
                  width: `${Math.min((stats.currentDailyWithdraw / line.dailyWithdrawLimit) * 100, 100)}%` 
                }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              مستخدم: {formatCurrency(stats.currentDailyWithdraw)}
            </div>
          </div>
        </div>

        {/* Custom Fields */}
        {wallet?.customFields && wallet.customFields.length > 0 && line.customFields && (
          <CustomFieldsDisplay
            fields={wallet.customFields}
            values={line.customFields}
            className="mb-4"
          />
        )}

        {/* Balance */}
        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm text-gray-600 mb-1">الرصيد الافتتاحي</div>
              <div className="text-lg font-bold text-gray-800">{formatCurrency(line.openingBalance || 0)}</div>
            </div>
            <div className="h-8 border-r border-gray-300 mx-4"></div>
            <div>
              <div className="text-sm text-gray-600 mb-1">الرصيد الحالي</div>
              <div className={`text-lg font-bold ${stats.currentBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(stats.currentBalance)}
              </div>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div 
          className="grid grid-cols-2 gap-2 mb-4 text-center text-xs sm:text-sm cursor-pointer hover:opacity-90 transition-opacity"
          onClick={onViewTransactions}
          title="عرض جميع العمليات لهذا الخط"
        >
          <div className="bg-blue-50 rounded-lg p-2">
            <div className={`text-sm sm:text-lg font-bold flex items-center justify-center ${
              stats.todayTransactions > 0 ? 'text-green-600' : 'text-blue-600'
            }`}>
              {stats.todayTransactions}
              {stats.todayTransactions > 0 && (
                <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
              )}
            </div>
            <div className={`text-xs ${stats.todayTransactions > 0 ? 'text-green-600' : 'text-blue-600'}`}>
              اليوم {stats.todayTransactions > 0 && '🔥'}
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-2">
            <div className="text-sm sm:text-lg font-bold text-green-600">{stats.monthlyTransactions}</div>
            <div className="text-xs text-green-600">الشهر</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-2">
            <div className="text-sm sm:text-lg font-bold text-purple-600">{stats.yearlyTransactions}</div>
            <div className="text-xs text-purple-600">السنة</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-2 relative">
            <div className="text-sm sm:text-lg font-bold text-orange-600">{stats.totalTransactions}</div>
            <div className="text-xs text-orange-600">الإجمالي</div>
            {stats.totalTransactions > 0 && (
              <span className="absolute top-1 right-1 text-blue-500">
                <List className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>

        {/* Time since creation */}
        <div className="text-xs text-gray-500 mb-4 text-center">
          {formatTimeAgo(line.createdAt)}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-1 sm:gap-2">
          <button
            onClick={onNewTransaction}
            className={`px-2 sm:px-3 py-2 rounded-lg transition-colors flex items-center justify-center text-xs sm:text-sm ${
              hasLimitWarning 
                ? 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100' 
                : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
            }`}
          >
            <Plus className="h-3 w-3 sm:h-4 sm:w-4 ml-1" />
            <span className="hidden sm:inline">عملية</span>
            <span className="sm:hidden">+</span>
          </button>
          <button
            onClick={onEdit}
            className="flex-1 bg-gray-100 text-gray-700 px-2 sm:px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center text-xs sm:text-sm"
          >
            <Edit className="h-3 w-3 sm:h-4 sm:w-4 ml-1" />
            <span className="hidden sm:inline">تعديل</span>
          </button>
          <button
            onClick={onDelete}
            className="flex-1 bg-red-50 text-red-600 px-2 sm:px-3 py-2 rounded-lg hover:bg-red-100 transition-colors flex items-center justify-center text-xs sm:text-sm"
          >
            <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 ml-1" />
            <span className="hidden sm:inline">حذف</span>
          </button>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, Calculator, Loader2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Line, Wallet, CommissionRule } from '../../types';
import { calculateCommission, formatCurrency } from '../../utils/commission';
import { showTransactionConfirm } from '../../utils/toast';

interface TransactionFormProps {
  line: Line;
  wallet: Wallet;
  commissionRules: CommissionRule[];
  onSave: (transaction: any) => void;
  onClose: () => void;
}

export function TransactionForm({ line, wallet, commissionRules, onSave, onClose }: TransactionFormProps) {
  const [formData, setFormData] = useState({
    type: 'withdraw' as 'withdraw' | 'deposit',
    amount: 0,
    customerWalletNumber: '',
    customerName: '',
    deliveryStatus: 'pending' as 'delivered' | 'pending',
    notes: ''
  });

  const [calculation, setCalculation] = useState({
    commission: 0,
    customerReceives: 0,
    commissionRule: undefined as CommissionRule | undefined
  });

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (formData.amount > 0) {
      const calc = calculateCommission(formData.amount, formData.type, commissionRules);
      setCalculation(calc);
    } else {
      setCalculation({ commission: 0, customerReceives: 0, commissionRule: undefined });
    }
  }, [formData.amount, formData.type, commissionRules]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const confirmed = await showTransactionConfirm(
      formData.type,
      formData.amount,
      calculation.commission,
      calculation.customerReceives
    );
    
    if (confirmed) {
      handleConfirm();
    }
  };

  const handleConfirm = () => {
    setLoading(true);
    const transaction = {
      lineId: line.id,
      type: formData.type,
      amount: formData.amount,
      commission: calculation.commission,
      customerReceives: calculation.customerReceives,
      customerWalletNumber: formData.customerWalletNumber,
      customerName: formData.customerName || `عميل-${Date.now()}`,
      deliveryStatus: formData.deliveryStatus,
      notes: formData.notes,
      createdAt: new Date().toISOString()
    };

    onSave(transaction);
  };

  const isNearLimit = () => {
    const currentLimit = formData.type === 'withdraw' 
      ? line.monthlyWithdrawLimit 
      : line.monthlyDepositLimit;
    
    // This would need to be calculated based on current month's transactions
    const currentUsage = 0; // TODO: Calculate from existing transactions
    
    return (currentUsage + formData.amount) / currentLimit > 0.8;
  };

  const hasExceededLimit = () => {
    const currentLimit = formData.type === 'withdraw' 
      ? line.monthlyWithdrawLimit 
      : line.monthlyDepositLimit;
    
    const currentUsage = 0; // TODO: Calculate from existing transactions
    
    return (currentUsage + formData.amount) > currentLimit;
  };


  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold">عملية جديدة - {line.phoneNumber}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Transaction Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              نوع العملية *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({...formData, type: 'withdraw'})}
                className={`p-4 rounded-lg border-2 transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse ${
                  formData.type === 'withdraw'
                    ? 'border-red-500 bg-red-50 text-red-700 shadow-md'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <ArrowUpRight className="h-5 w-5" />
                <span className="font-medium">سحب</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, type: 'deposit'})}
                className={`p-4 rounded-lg border-2 transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse ${
                  formData.type === 'deposit'
                    ? 'border-green-500 bg-green-50 text-green-700 shadow-md'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <ArrowDownLeft className="h-5 w-5" />
                <span className="font-medium">إيداع</span>
              </button>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              المبلغ *
            </label>
            <input
              type="number"
              value={formData.amount || ''}
              onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="أدخل المبلغ"
              required
              min="1"
            />
          </div>

          {/* Commission Calculation */}
          {formData.amount > 0 && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center mb-2">
                <Calculator className="h-5 w-5 text-blue-600 ml-2" />
                <span className="font-semibold text-blue-900">حساب العمولة</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-700">المبلغ المطلوب:</span>
                  <span className="font-semibold text-blue-900">{formatCurrency(formData.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">العمولة:</span>
                  <span className="font-semibold text-red-600">-{formatCurrency(calculation.commission)}</span>
                </div>
                <div className="flex justify-between border-t border-blue-200 pt-2 font-bold text-base">
                  <span className="text-blue-900">يستلم العميل:</span>
                  <span className="text-green-600">{formatCurrency(calculation.customerReceives)}</span>
                </div>
              </div>
              <div className="mt-3 text-xs text-blue-600 bg-blue-100 rounded px-2 py-1">
                💡 العمولة محسوبة تلقائياً حسب قواعد النظام
              </div>
            </div>
          )}

          {/* Limit Warnings */}
          {formData.amount > 0 && isNearLimit() && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-yellow-600 ml-2" />
                <span className="text-sm text-yellow-800">
                  ⚠️ تحذير: اقتراب من الحد الشهري المسموح
                </span>
              </div>
            </div>
          )}

          {formData.amount > 0 && hasExceededLimit() && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-red-600 ml-2" />
                <span className="text-sm text-red-800">
                  🚫 خطأ: تجاوز الحد الشهري المسموح
                </span>
              </div>
            </div>
          )}

          {/* Customer Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                رقم محفظة العميل
              </label>
              <input
                type="text"
                value={formData.customerWalletNumber}
                onChange={(e) => setFormData({...formData, customerWalletNumber: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="01xxxxxxxxx"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                اسم العميل
              </label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="اسم العميل (اختياري)"
                dir="rtl"
              />
            </div>
          </div>

          {/* Delivery Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              حالة التسليم
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({...formData, deliveryStatus: 'delivered'})}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.deliveryStatus === 'delivered'
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                تم التسليم
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, deliveryStatus: 'pending'})}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.deliveryStatus === 'pending'
                    ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                لم يتم التسليم
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ملاحظات
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="ملاحظات إضافية (اختياري)"
              dir="rtl"
            />
          </div>

          <div className="flex space-x-3 rtl:space-x-reverse pt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!formData.amount || hasExceededLimit() || loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري المعالجة...
                </>
              ) : (
                'متابعة'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
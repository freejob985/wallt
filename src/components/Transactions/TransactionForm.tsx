import React, { useState, useEffect } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { X, AlertTriangle, Calculator, Loader2, ArrowUpRight, ArrowDownLeft, Edit3, User } from 'lucide-react';
import { Line, CommissionRule } from '../../types';
import { calculateCommission, formatCurrency } from '../../utils/commission';
import { showTransactionConfirm, showError } from '../../utils/toast';
import { CustomerAutoComplete } from '../Common';
import { useAuth } from '../../contexts/AuthContext';

interface TransactionFormProps {
  line: Line;
  commissionRules: CommissionRule[];
  defaultCommissionRate?: number;
  onSave: (transaction: {
    lineId: string;
    type: 'withdraw' | 'deposit';
    amount: number;
    commission: number;
    customerReceives: number;
    customerWalletNumber: string;
    customerName: string;
    deliveryStatus: 'delivered' | 'pending';
    notes: string;
    createdAt: string;
  }) => void;
  onClose: () => void;
}

export function TransactionForm({ line, commissionRules, defaultCommissionRate = 2, onSave, onClose }: TransactionFormProps) {
  const { userData } = useAuth();
  const [formData, setFormData] = useState({
    type: 'withdraw' as 'withdraw' | 'deposit',
    amount: 0,
    customerWalletNumber: '',
    customerName: '',
    deliveryStatus: 'pending' as 'delivered' | 'pending',
    notes: ''
  });

  const [selectedCustomer, setSelectedCustomer] = useState<{
    id: string;
    name: string;
    mobile: string;
    username?: string;
  } | null>(null);

  const [manualCommission, setManualCommission] = useState({
    enabled: false,
    value: 0,
    type: 'fixed' as 'fixed' | 'percentage'
  });

  const [calculation, setCalculation] = useState({
    commission: 0,
    customerReceives: 0,
    commissionRule: undefined as CommissionRule | undefined
  });

  const [loading, setLoading] = useState(false);

  // Handle ESC key for modal
  useEscapeKey(() => {
    onClose();
  }, true);

  // Reset form when component unmounts or closes
  const resetForm = () => {
    setFormData({
      type: 'withdraw',
      amount: 0,
      customerWalletNumber: '',
      customerName: '',
      deliveryStatus: 'pending',
      notes: ''
    });
    setSelectedCustomer(null);
    setManualCommission({
      enabled: false,
      value: 0,
      type: 'fixed'
    });
  };

  // Reset form when component unmounts
  useEffect(() => {
    return () => {
      resetForm();
    };
  }, []);

  // Auto-fill customer data when component loads
  useEffect(() => {
    // Set default customer name and wallet number
    setFormData(prev => ({
      ...prev,
      customerName: line.owner.name,
      customerWalletNumber: line.owner.mobile
    }));
  }, [line]);

  // Auto-fill user data for new users (if userData is available and no customer selected)
  useEffect(() => {
    if (userData && !selectedCustomer) {
      // Check if form is using default line owner data or is empty
      const isUsingDefaultData = formData.customerName === line.owner.name && formData.customerWalletNumber === line.owner.mobile;
      const isFormEmpty = !formData.customerName && !formData.customerWalletNumber;
      
      if (isUsingDefaultData || isFormEmpty) {
        // Auto-fill with user data for new users
        setFormData(prev => ({
          ...prev,
          customerName: userData.username, // Use username as customer name
          customerWalletNumber: userData.mobile
        }));
      }
    }
  }, [userData, selectedCustomer, line.owner.name, line.owner.mobile, formData.customerName, formData.customerWalletNumber]);

  // Handle customer selection
  const handleCustomerSelect = (customer: {
    id: string;
    name: string;
    mobile: string;
    username?: string;
  } | null) => {
    setSelectedCustomer(customer);
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customerName: customer.name,
        customerWalletNumber: customer.mobile
      }));
    }
  };

  useEffect(() => {
    if (formData.amount > 0) {
      let calc;
      if (manualCommission.enabled) {
        // حساب العمولة يدوياً
        let commission = 0;
        if (manualCommission.type === 'percentage') {
          commission = (formData.amount * manualCommission.value) / 100;
        } else {
          commission = manualCommission.value;
        }
        // التأكد من أن العمولة لا تتجاوز المبلغ
        commission = Math.min(commission, formData.amount);
        commission = Math.max(0, commission);
        
        calc = {
          commission: Math.round(commission * 100) / 100,
          customerReceives: Math.round((formData.amount - commission) * 100) / 100,
          commissionRule: undefined
        };
      } else {
        // استخدام قواعد العمولة أو المعدل الافتراضي من الإعدادات
        calc = calculateCommission(formData.amount, formData.type, commissionRules, defaultCommissionRate);
      }
        setCalculation({
          commission: calc.commission,
          customerReceives: calc.customerReceives,
          commissionRule: calc.commissionRule
        });
    } else {
      setCalculation({ commission: 0, customerReceives: 0, commissionRule: undefined });
    }
  }, [formData.amount, formData.type, commissionRules, manualCommission, defaultCommissionRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // التأكد من وجود عمولة صحيحة
    if (calculation.commission < 0 || calculation.customerReceives < 0) {
      showError('خطأ في حساب العمولة');
      return;
    }
    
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
            <div className="space-y-4">
              {/* Manual Commission Toggle */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="manualCommission"
                    checked={manualCommission.enabled}
                    onChange={(e) => setManualCommission({...manualCommission, enabled: e.target.checked})}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="manualCommission" className="mr-2 text-sm font-medium text-gray-700">
                    تحديد العمولة يدوياً
                  </label>
                </div>
                <Edit3 className="h-4 w-4 text-gray-400" />
              </div>

              {/* Manual Commission Input */}
              {manualCommission.enabled && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-medium text-yellow-900 mb-3">تحديد العمولة يدوياً</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-yellow-800 mb-1">
                        نوع العمولة
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setManualCommission({...manualCommission, type: 'percentage'})}
                          className={`p-2 rounded text-sm transition-all ${
                            manualCommission.type === 'percentage'
                              ? 'bg-yellow-200 text-yellow-900 font-medium'
                              : 'bg-white text-yellow-700 hover:bg-yellow-100'
                          }`}
                        >
                          نسبة مئوية
                        </button>
                        <button
                          type="button"
                          onClick={() => setManualCommission({...manualCommission, type: 'fixed'})}
                          className={`p-2 rounded text-sm transition-all ${
                            manualCommission.type === 'fixed'
                              ? 'bg-yellow-200 text-yellow-900 font-medium'
                              : 'bg-white text-yellow-700 hover:bg-yellow-100'
                          }`}
                        >
                          مبلغ ثابت
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-yellow-800 mb-1">
                        قيمة العمولة
                      </label>
                      <input
                        type="number"
                        value={manualCommission.value || ''}
                        onChange={(e) => setManualCommission({...manualCommission, value: Number(e.target.value)})}
                        className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        placeholder={manualCommission.type === 'percentage' ? 'النسبة المئوية' : 'المبلغ بالجنيه'}
                        min="0"
                        max={manualCommission.type === 'percentage' ? '100' : formData.amount.toString()}
                        step={manualCommission.type === 'percentage' ? '0.1' : '1'}
                      />
                      {manualCommission.type === 'percentage' && manualCommission.value > 100 && (
                        <p className="text-xs text-red-600 mt-1">النسبة لا يمكن أن تتجاوز 100%</p>
                      )}
                      {manualCommission.type === 'fixed' && manualCommission.value > formData.amount && (
                        <p className="text-xs text-red-600 mt-1">العمولة لا يمكن أن تتجاوز المبلغ</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Commission Display */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center mb-2">
                <Calculator className="h-5 w-5 text-blue-600 ml-2" />
                <span className="font-semibold text-blue-900">
                  {manualCommission.enabled ? 'عمولة يدوية' : 'حساب العمولة التلقائي'}
                </span>
                {!manualCommission.enabled && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full mr-2">
                    {calculation.commissionRule ? (
                      `قاعدة: ${calculation.commissionRule.commissionType === 'percentage' ? 
                        `${calculation.commissionRule.value}%` : 
                        `${calculation.commissionRule.value} ج.م`}`
                    ) : (
                      `معدل افتراضي: ${defaultCommissionRate}%`
                    )}
                  </span>
                )}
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
                💡 {manualCommission.enabled ? 
                  'تم تحديد العمولة يدوياً' : 
                  calculation.commissionRule ? 
                    'العمولة محسوبة حسب قواعد العمولات المخصصة' :
                    `العمولة محسوبة حسب المعدل الافتراضي (${defaultCommissionRate}%) من إعدادات النظام`
                }
              </div>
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

          {/* Commission Validation Warnings */}
          {manualCommission.enabled && manualCommission.value > 0 && (
            <>
              {manualCommission.type === 'percentage' && manualCommission.value > 100 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center">
                    <AlertTriangle className="h-5 w-5 text-red-600 ml-2" />
                    <span className="text-sm text-red-800">
                      🚫 خطأ: النسبة المئوية لا يمكن أن تتجاوز 100%
                    </span>
                  </div>
                </div>
              )}
              {manualCommission.type === 'fixed' && manualCommission.value > formData.amount && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center">
                    <AlertTriangle className="h-5 w-5 text-red-600 ml-2" />
                    <span className="text-sm text-red-800">
                      🚫 خطأ: العمولة لا يمكن أن تتجاوز المبلغ المطلوب
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
          {/* Customer Details */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                البحث عن العميل
                <span className="text-xs text-blue-600 mr-1">(اختياري)</span>
              </label>
              <CustomerAutoComplete
                value={formData.customerName}
                onChange={(value) => setFormData({...formData, customerName: value})}
                onCustomerSelect={handleCustomerSelect}
                placeholder="ابحث عن العميل بالاسم أو رقم الهاتف..."
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  رقم محفظة العميل
                  <span className="text-xs text-blue-600 mr-1">(مملوء تلقائياً)</span>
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
                  <span className="text-xs text-blue-600 mr-1">(مملوء تلقائياً)</span>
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

            {/* Selected Customer Info */}
            {selectedCustomer && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-blue-900">
                        {selectedCustomer.name}
                      </div>
                      <div className="text-xs text-blue-700">
                        {selectedCustomer.mobile}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCustomerSelect(null)}
                    className="text-blue-400 hover:text-blue-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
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
              disabled={
                !formData.amount || 
                hasExceededLimit() || 
                loading ||
                (manualCommission.enabled && manualCommission.type === 'percentage' && manualCommission.value > 100) ||
                (manualCommission.enabled && manualCommission.type === 'fixed' && manualCommission.value > formData.amount) ||
                calculation.customerReceives < 0
              }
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
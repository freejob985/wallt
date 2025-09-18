import React, { useState, useEffect } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X,
  Calculator,
  Percent,
  DollarSign
} from 'lucide-react';
import { ref, get, set, push, remove } from 'firebase/database';
import { database } from '../../lib/firebase';
import { CommissionRule } from '../../types';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';
import { formatCurrency } from '../../utils/commission';

export function CommissionManager() {
  const [rules, setRules] = useState<CommissionRule[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingRule, setEditingRule] = useState<CommissionRule | null>(null);
  const [loading, setLoading] = useState(true);

  // Handle ESC key for modal
  useEscapeKey(() => {
    if (showForm) {
      setShowForm(false);
      setEditingRule(null);
    }
  }, showForm);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    type: 'withdraw' as 'withdraw' | 'deposit',
    minAmount: 0,
    maxAmount: 0,
    commissionType: 'percentage' as 'percentage' | 'fixed',
    value: 0,
    isActive: true
  });

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      const rulesRef = ref(database, 'commissionRules');
      const snapshot = await get(rulesRef);
      
      if (snapshot.exists()) {
        const rulesData = snapshot.val();
        const rulesList = Object.keys(rulesData).map(key => ({
          ...rulesData[key],
          id: key
        }));
        setRules(rulesList.sort((a, b) => a.minAmount - b.minAmount));
      }
    } catch (error) {
      console.error('Error loading commission rules:', error);
      showError('حدث خطأ أثناء تحميل قواعد العمولة');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const rulesRef = ref(database, 'commissionRules');
      
      if (editingRule) {
        // Update existing rule
        await set(ref(database, `commissionRules/${editingRule.id}`), {
          ...formData,
          createdAt: editingRule.createdAt
        });
        showSuccess('تم تحديث قاعدة العمولة بنجاح');
      } else {
        // Add new rule
        const newRef = push(rulesRef);
        await set(newRef, {
          ...formData,
          createdAt: new Date().toISOString()
        });
        showSuccess('تم إضافة قاعدة العمولة بنجاح');
      }
      
      setShowForm(false);
      setEditingRule(null);
      resetForm();
      await loadRules();
    } catch (error) {
      console.error('Error saving commission rule:', error);
      showError('حدث خطأ أثناء حفظ قاعدة العمولة');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    const confirmed = await confirmDelete(
      'حذف قاعدة العمولة',
      'هل أنت متأكد من حذف هذه القاعدة؟'
    );
    if (!confirmed) return;

    try {
      await remove(ref(database, `commissionRules/${ruleId}`));
      showSuccess('تم حذف قاعدة العمولة بنجاح');
      await loadRules();
    } catch (error) {
      console.error('Error deleting commission rule:', error);
      showError('حدث خطأ أثناء حذف قاعدة العمولة');
    }
  };

  const handleEditRule = (rule: CommissionRule) => {
    setEditingRule(rule);
    setFormData({
      type: rule.type,
      minAmount: rule.minAmount,
      maxAmount: rule.maxAmount,
      commissionType: rule.commissionType,
      value: rule.value,
      isActive: rule.isActive
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      type: 'withdraw',
      minAmount: 0,
      maxAmount: 0,
      commissionType: 'percentage',
      value: 0,
      isActive: true
    });
  };

  const calculatePreview = (amount: number) => {
    if (formData.commissionType === 'percentage') {
      return (amount * formData.value) / 100;
    }
    return formData.value;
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
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-gray-900">إدارة العمولات</h3>
          <p className="text-gray-600">تحديد قواعد حساب العمولة للعمليات</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="h-4 w-4 ml-2" />
          إضافة قاعدة
        </button>
      </div>

      {/* Rules List */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  النوع
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المدى
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  العمولة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rules.map((rule) => (
                <tr key={rule.id} className={!rule.isActive ? 'opacity-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      rule.type === 'withdraw' 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {rule.type === 'withdraw' ? 'سحب' : 'إيداع'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(rule.minAmount)} - {
                      rule.maxAmount === Number.MAX_SAFE_INTEGER 
                        ? 'بلا حدود' 
                        : formatCurrency(rule.maxAmount)
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {rule.commissionType === 'percentage' 
                      ? `${rule.value}%` 
                      : formatCurrency(rule.value)
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      rule.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {rule.isActive ? 'نشط' : 'غير نشط'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <button
                        onClick={() => handleEditRule(rule)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rules.length === 0 && (
        <div className="text-center py-12">
          <Calculator className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد قواعد عمولة</h3>
          <p className="text-gray-500 mb-4">ابدأ بإضافة قواعد لحساب العمولة</p>
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            إضافة قاعدة جديدة
          </button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold">
                {editingRule ? 'تعديل قاعدة العمولة' : 'إضافة قاعدة عمولة جديدة'}
              </h3>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingRule(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSaveRule} className="p-6 space-y-4">
              {/* Transaction Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  نوع العملية *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, type: 'withdraw'})}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      formData.type === 'withdraw'
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    سحب
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, type: 'deposit'})}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      formData.type === 'deposit'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    إيداع
                  </button>
                </div>
              </div>

              {/* Amount Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الحد الأدنى *
                  </label>
                  <input
                    type="number"
                    value={formData.minAmount || ''}
                    onChange={(e) => setFormData({...formData, minAmount: Number(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الحد الأقصى *
                  </label>
                  <input
                    type="number"
                    value={formData.maxAmount || ''}
                    onChange={(e) => setFormData({...formData, maxAmount: Number(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    min="0"
                  />
                </div>
              </div>

              {/* Commission Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  نوع العمولة *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, commissionType: 'percentage'})}
                    className={`p-3 rounded-lg border-2 transition-all flex items-center justify-center ${
                      formData.commissionType === 'percentage'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Percent className="h-4 w-4 ml-1" />
                    نسبة مئوية
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, commissionType: 'fixed'})}
                    className={`p-3 rounded-lg border-2 transition-all flex items-center justify-center ${
                      formData.commissionType === 'fixed'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <DollarSign className="h-4 w-4 ml-1" />
                    مبلغ ثابت
                  </button>
                </div>
              </div>

              {/* Commission Value */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  قيمة العمولة *
                </label>
                <input
                  type="number"
                  value={formData.value || ''}
                  onChange={(e) => setFormData({...formData, value: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={formData.commissionType === 'percentage' ? 'النسبة المئوية' : 'المبلغ بالجنيه'}
                  required
                  min="0"
                  step={formData.commissionType === 'percentage' ? '0.1' : '1'}
                />
              </div>

              {/* Preview */}
              {formData.value > 0 && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h4 className="font-medium text-gray-900 mb-2">معاينة العمولة:</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div>على مبلغ 100 ج.م: عمولة {formatCurrency(calculatePreview(100))} - يستلم العميل {formatCurrency(100 - calculatePreview(100))}</div>
                    <div>على مبلغ 500 ج.م: عمولة {formatCurrency(calculatePreview(500))} - يستلم العميل {formatCurrency(500 - calculatePreview(500))}</div>
                    <div>على مبلغ 1000 ج.م: عمولة {formatCurrency(calculatePreview(1000))} - يستلم العميل {formatCurrency(1000 - calculatePreview(1000))}</div>
                  </div>
                </div>
              )}

              {/* Active Status */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isActive" className="mr-2 text-sm text-gray-900">
                  تفعيل هذه القاعدة
                </label>
              </div>

              <div className="flex space-x-3 rtl:space-x-reverse pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingRule(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 ml-2" />
                      {editingRule ? 'تحديث' : 'حفظ'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
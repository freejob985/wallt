import React, { useState, useEffect } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { X, Settings } from 'lucide-react';
import { Line, Wallet, CustomField } from '../../types';
import { CustomFieldInput, CustomFieldsManager } from '../Common';

interface LineFormProps {
  line?: Line | null;
  wallets: Wallet[];
  onSave: (line: Omit<Line, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export function LineForm({ line, wallets, onSave, onClose }: LineFormProps) {
  // Handle ESC key for modal
  useEscapeKey(() => {
    onClose();
  }, true);

  const [formData, setFormData] = useState({
    phoneNumber: '',
    walletId: '',
    dailyDepositLimit: 50000,
    dailyWithdrawLimit: 20000,
    monthlyDepositLimit: 1000000,
    monthlyWithdrawLimit: 500000,
    openingBalance: 50000,
    owner: {
      name: '',
      nationalId: '',
      mobile: ''
    },
    isStarred: false,
    customFields: {}
  });

  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [customFieldsValues, setCustomFieldsValues] = useState<Record<string, any>>({});
  const [showCustomFieldsManager, setShowCustomFieldsManager] = useState(false);

  useEffect(() => {
    if (line) {
      setFormData({
        phoneNumber: line.phoneNumber,
        walletId: line.walletId,
        dailyDepositLimit: line.dailyDepositLimit,
        dailyWithdrawLimit: line.dailyWithdrawLimit,
        monthlyDepositLimit: line.monthlyDepositLimit,
        monthlyWithdrawLimit: line.monthlyWithdrawLimit,
        openingBalance: line.openingBalance || 50000,
        owner: line.owner,
        isStarred: line.isStarred,
        customFields: line.customFields || {}
      });
      setCustomFieldsValues(line.customFields || {});
    }
  }, [line]);

  // Load custom fields from wallet
  useEffect(() => {
    if (formData.walletId) {
      const selectedWallet = wallets.find(w => w.id === formData.walletId);
      if (selectedWallet?.customFields) {
        setCustomFields(selectedWallet.customFields);
      } else {
        setCustomFields([]);
        setCustomFieldsValues({});
      }
    }
  }, [formData.walletId, wallets]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      customFields: customFieldsValues
    });
  };

  const handleCustomFieldChange = (fieldId: string, value: any) => {
    setCustomFieldsValues(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold">
            {line ? 'تعديل الخط' : 'إضافة خط جديد'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                رقم الهاتف *
              </label>
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="01xxxxxxxxx"
                required
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                المحفظة *
              </label>
              <select
                value={formData.walletId}
                onChange={(e) => setFormData({...formData, walletId: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">اختر المحفظة</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>
                    {wallet.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Owner Info */}
          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3">بيانات المالك</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  اسم المالك *
                </label>
                <input
                  type="text"
                  value={formData.owner.name}
                  onChange={(e) => setFormData({
                    ...formData,
                    owner: {...formData.owner, name: e.target.value}
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="أدخل اسم المالك"
                  required
                  dir="rtl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الرقم القومي *
                </label>
                <input
                  type="text"
                  value={formData.owner.nationalId}
                  onChange={(e) => setFormData({
                    ...formData,
                    owner: {...formData.owner, nationalId: e.target.value}
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="xxxxxxxxxxxxxx"
                  required
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  رقم الموبايل
                </label>
                <input
                  type="tel"
                  value={formData.owner.mobile}
                  onChange={(e) => setFormData({
                    ...formData,
                    owner: {...formData.owner, mobile: e.target.value}
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Opening Balance */}
          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3">الرصيد الافتتاحي</h4>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الرصيد الافتتاحي (جنيه)
                </label>
                <input
                  type="number"
                  value={formData.openingBalance}
                  onChange={(e) => setFormData({...formData, openingBalance: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
                <p className="text-xs text-gray-500 mt-1">
                  الرصيد الافتتاحي قابل للزيادة والنقص على حسب عمليات السحب والإيداع
                </p>
              </div>
            </div>
          </div>

          {/* Limits */}
          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3">الحدود</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  حد الإيداع اليومي (جنيه)
                </label>
                <input
                  type="number"
                  value={formData.dailyDepositLimit}
                  onChange={(e) => setFormData({...formData, dailyDepositLimit: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  حد السحب اليومي (جنيه)
                </label>
                <input
                  type="number"
                  value={formData.dailyWithdrawLimit}
                  onChange={(e) => setFormData({...formData, dailyWithdrawLimit: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  حد الإيداع الشهري (جنيه)
                </label>
                <input
                  type="number"
                  value={formData.monthlyDepositLimit}
                  onChange={(e) => setFormData({...formData, monthlyDepositLimit: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  حد السحب الشهري (جنيه)
                </label>
                <input
                  type="number"
                  value={formData.monthlyWithdrawLimit}
                  onChange={(e) => setFormData({...formData, monthlyWithdrawLimit: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
            </div>
          </div>

          {/* Custom Fields */}
          {customFields.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-md font-semibold text-gray-900">الحقول المخصصة</h4>
                <button
                  type="button"
                  onClick={() => setShowCustomFieldsManager(true)}
                  className="flex items-center px-2 py-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <Settings className="h-4 w-4 ml-1" />
                  إدارة الحقول
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {customFields.map((field) => (
                  <CustomFieldInput
                    key={field.id}
                    field={field}
                    value={customFieldsValues[field.id]}
                    onChange={(value) => handleCustomFieldChange(field.id, value)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Star Option */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isStarred"
              checked={formData.isStarred}
              onChange={(e) => setFormData({...formData, isStarred: e.target.checked})}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="isStarred" className="mr-2 text-sm text-gray-900">
              تمييز هذا الخط بالنجمة
            </label>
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
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {line ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>

      {/* Custom Fields Manager Modal */}
      {showCustomFieldsManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold">إدارة الحقول المخصصة</h3>
              <button
                onClick={() => setShowCustomFieldsManager(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <CustomFieldsManager
                customFields={customFields}
                onFieldsChange={(fields) => {
                  setCustomFields(fields);
                  // Update wallet custom fields
                  const selectedWallet = wallets.find(w => w.id === formData.walletId);
                  if (selectedWallet) {
                    // This would need to be handled by the parent component
                    // to update the wallet in the database
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
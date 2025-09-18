import React, { useState, useEffect } from 'react';
import { ref, get, set } from 'firebase/database';
import { database } from '../../lib/firebase';
import { CustomField, Wallet } from '../../types';
import { CustomFieldsManager } from '../Common';
import { showSuccess, showError } from '../../utils/toast';

export function CustomFieldsSettings() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<string>('');
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWallets();
  }, []);

  const loadWallets = async () => {
    try {
      setLoading(true);
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      
      if (walletsSnapshot.exists()) {
        const walletsData = walletsSnapshot.val();
        const walletsList = Object.keys(walletsData).map(key => ({
          ...walletsData[key],
          id: key
        }));
        setWallets(walletsList);
        
        if (walletsList.length > 0) {
          setSelectedWallet(walletsList[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading wallets:', error);
      showError('حدث خطأ أثناء تحميل المحافظ');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomFields = async (walletId: string) => {
    try {
      const walletRef = ref(database, `wallets/${walletId}`);
      const walletSnapshot = await get(walletRef);
      
      if (walletSnapshot.exists()) {
        const walletData = walletSnapshot.val();
        setCustomFields(walletData.customFields || []);
      } else {
        setCustomFields([]);
      }
    } catch (error) {
      console.error('Error loading custom fields:', error);
      showError('حدث خطأ أثناء تحميل الحقول المخصصة');
    }
  };

  const saveCustomFields = async (fields: CustomField[]) => {
    if (!selectedWallet) return;

    try {
      const walletRef = ref(database, `wallets/${selectedWallet}`);
      const walletSnapshot = await get(walletRef);
      
      if (walletSnapshot.exists()) {
        const walletData = walletSnapshot.val();
        await set(walletRef, {
          ...walletData,
          customFields: fields
        });
        showSuccess('تم حفظ الحقول المخصصة بنجاح');
      }
    } catch (error) {
      console.error('Error saving custom fields:', error);
      showError('حدث خطأ أثناء حفظ الحقول المخصصة');
    }
  };

  useEffect(() => {
    if (selectedWallet) {
      loadCustomFields(selectedWallet);
    }
  }, [selectedWallet]);

  const handleFieldsChange = (fields: CustomField[]) => {
    setCustomFields(fields);
    saveCustomFields(fields);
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
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">إدارة الحقول المخصصة</h2>
        <p className="text-sm text-gray-500 mt-1">
          إدارة الحقول المخصصة لكل محفظة في النظام
        </p>
      </div>

      {/* Wallet Selection */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          اختر المحفظة
        </label>
        <select
          value={selectedWallet}
          onChange={(e) => setSelectedWallet(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name}
            </option>
          ))}
        </select>
      </div>

      {/* Custom Fields Manager */}
      {selectedWallet && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              الحقول المخصصة لمحفظة: {wallets.find(w => w.id === selectedWallet)?.name}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              يمكنك إضافة وتعديل وحذف الحقول المخصصة لهذه المحفظة
            </p>
          </div>
          
          <CustomFieldsManager
            customFields={customFields}
            onFieldsChange={handleFieldsChange}
          />
        </div>
      )}

      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">معلومات مهمة</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• الحقول المخصصة ستظهر في نموذج إنشاء وتعديل الخطوط</li>
          <li>• يمكن استخدام أنواع مختلفة من الحقول: نص، رقم، قائمة منسدلة، مربع اختيار</li>
          <li>• الحقول المطلوبة يجب ملؤها قبل حفظ الخط</li>
          <li>• يمكن إضافة خيارات متعددة للحقول من نوع القائمة المنسدلة</li>
        </ul>
      </div>
    </div>
  );
}

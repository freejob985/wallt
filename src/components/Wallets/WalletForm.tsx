import React, { useState, useEffect } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { X, Eye } from 'lucide-react';
import { Wallet } from '../../types';

interface WalletFormProps {
  wallet?: Wallet | null;
  onSave: (wallet: Omit<Wallet, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

const defaultIcons = ['📱', '💳', '💰', '🏦', '💸', '🎯', '🔥', '⭐'];
const defaultColors = ['#E60012', '#00B04F', '#FF6B35', '#1B365D', '#9C27B0', '#FF9800', '#4CAF50', '#2196F3'];

export function WalletForm({ wallet, onSave, onClose }: WalletFormProps) {
  // Handle ESC key for modal
  useEscapeKey(() => {
    onClose();
  }, true);

  const [formData, setFormData] = useState({
    name: '',
    icon: '💳',
    color: '#2196F3',
    isDefault: false
  });

  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (wallet) {
      setFormData({
        name: wallet.name,
        icon: wallet.icon || '💳',
        color: wallet.color,
        isDefault: wallet.isDefault
      });
    }
  }, [wallet]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold">
            {wallet ? 'تعديل المحفظة' : 'إضافة محفظة جديدة'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              اسم المحفظة *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="أدخل اسم المحفظة"
              required
              dir="rtl"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الأيقونة
            </label>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {defaultIcons.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setFormData({...formData, icon})}
                  className={`w-12 h-12 rounded-lg border-2 transition-all flex items-center justify-center text-xl ${
                    formData.icon === icon
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={formData.icon}
              onChange={(e) => setFormData({...formData, icon: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="أو أدخل أيقونة مخصصة"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              اللون
            </label>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {defaultColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({...formData, color})}
                  className={`w-12 h-12 rounded-lg border-2 transition-all ${
                    formData.color === color
                      ? 'border-gray-800 scale-110'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <input
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({...formData, color: e.target.value})}
              className="w-full h-12 border border-gray-300 rounded-lg cursor-pointer"
            />
          </div>

          {/* Preview */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                معاينة
              </label>
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center text-blue-600 hover:text-blue-700"
              >
                <Eye className="h-4 w-4 ml-1" />
                {showPreview ? 'إخفاء' : 'عرض'}
              </button>
            </div>
            
            {showPreview && (
              <div 
                className="bg-white rounded-xl shadow-md p-4 border"
                style={{ borderTopColor: formData.color, borderTopWidth: '4px' }}
              >
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
                    style={{ backgroundColor: formData.color }}
                  >
                    {formData.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{formData.name || 'اسم المحفظة'}</h3>
                  </div>
                </div>
              </div>
            )}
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
              {wallet ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
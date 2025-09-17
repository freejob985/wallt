import React from 'react';
import { Edit, Trash2, Phone } from 'lucide-react';
import { Wallet } from '../../types';

interface WalletCardProps {
  wallet: Wallet;
  linesCount: number;
  onEdit: () => void;
  onDelete: () => void;
}

export function WalletCard({ wallet, linesCount, onEdit, onDelete }: WalletCardProps) {
  return (
    <div 
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border"
      style={{ borderTopColor: wallet.color, borderTopWidth: '4px' }}
    >
      <div className="p-6">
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
        </div>

        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center">
            <Phone className="h-4 w-4 ml-1" />
            <span>{linesCount} خط</span>
          </div>
        </div>

        <div className="flex space-x-2 rtl:space-x-reverse">
          <button
            onClick={onEdit}
            className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center"
          >
            <Edit className="h-4 w-4 ml-1" />
            تعديل
          </button>
          {!wallet.isDefault && (
            <button
              onClick={onDelete}
              className="flex-1 bg-red-50 text-red-600 px-3 py-2 rounded-lg hover:bg-red-100 transition-colors flex items-center justify-center"
            >
              <Trash2 className="h-4 w-4 ml-1" />
              حذف
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
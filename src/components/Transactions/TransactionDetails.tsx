import React from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { X, Download, Share2, Copy, Calendar, User, Phone, CreditCard, DollarSign } from 'lucide-react';
import { Transaction, Line, Wallet } from '../../types';
import { formatDate, formatCurrency } from '../../utils/dateUtils';

interface TransactionDetailsProps {
  transaction: Transaction;
  line?: Line;
  wallet?: Wallet;
  onClose: () => void;
  onExportPDF: () => void;
  onShareWhatsApp: () => void;
  onCopyDetails: () => void;
}

export function TransactionDetails({
  transaction,
  line,
  wallet,
  onClose,
  onExportPDF,
  onShareWhatsApp,
  onCopyDetails
}: TransactionDetailsProps) {
  // Handle ESC key for modal
  useEscapeKey(() => {
    onClose();
  }, true);

  const isWithdraw = transaction.type === 'withdraw';
  const isDelivered = transaction.deliveryStatus === 'delivered';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold">تفاصيل العملية</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Transaction Header */}
          <div className="text-center">
            <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
              isWithdraw 
                ? 'bg-red-100 text-red-800' 
                : 'bg-green-100 text-green-800'
            }`}>
              {isWithdraw ? 'عملية سحب' : 'عملية إيداع'}
            </div>
            <div className="mt-2 text-2xl font-bold text-gray-900">
              {formatCurrency(transaction.amount)}
            </div>
            <div className="text-sm text-gray-500">
              رقم العملية: #{transaction.id}
            </div>
          </div>

          {/* Amount Breakdown */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-3">تفاصيل المبلغ</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-blue-700">المبلغ المطلوب:</span>
                <span className="font-semibold text-blue-900">{formatCurrency(transaction.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">العمولة:</span>
                <span className="font-semibold text-red-600">-{formatCurrency(transaction.commission)}</span>
              </div>
              <div className="flex justify-between border-t border-blue-200 pt-2">
                <span className="font-semibold text-blue-900">يستلم العميل:</span>
                <span className="font-bold text-green-600">{formatCurrency(transaction.customerReceives)}</span>
              </div>
            </div>
          </div>

          {/* Line and Wallet Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <Phone className="h-5 w-5 text-gray-400 ml-2" />
                <span className="font-medium text-gray-700">معلومات الخط</span>
              </div>
              <div className="space-y-1 text-sm">
                <div>رقم الهاتف: {line?.phoneNumber}</div>
                <div>المالك: {line?.owner.name}</div>
                <div>الرقم القومي: {line?.owner.nationalId}</div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center mb-2">
                <CreditCard className="h-5 w-5 text-gray-400 ml-2" />
                <span className="font-medium text-gray-700">معلومات المحفظة</span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex items-center">
                  <span 
                    className="w-4 h-4 rounded-full ml-2"
                    style={{ backgroundColor: wallet?.color }}
                  ></span>
                  {wallet?.name}
                </div>
                <div>الأيقونة: {wallet?.icon}</div>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center mb-2">
              <User className="h-5 w-5 text-gray-400 ml-2" />
              <span className="font-medium text-gray-700">معلومات العميل</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">الاسم: </span>
                <span className="font-medium">{transaction.customerName}</span>
              </div>
              {transaction.customerWalletNumber && (
                <div>
                  <span className="text-gray-600">رقم المحفظة: </span>
                  <span className="font-medium" dir="ltr">{transaction.customerWalletNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Status and Date */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center mb-2">
              <Calendar className="h-5 w-5 text-gray-400 ml-2" />
              <span className="font-medium text-gray-700">معلومات العملية</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">التاريخ: </span>
                <span className="font-medium">{formatDate(transaction.createdAt)}</span>
              </div>
              <div>
                <span className="text-gray-600">حالة التسليم: </span>
                <span className={`font-medium ${
                  isDelivered ? 'text-green-600' : 'text-yellow-600'
                }`}>
                  {isDelivered ? 'تم التسليم' : 'لم يتم التسليم'}
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {transaction.notes && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-900 mb-2">ملاحظات</h4>
              <p className="text-yellow-800 text-sm">{transaction.notes}</p>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t">
            <button
              onClick={onExportPDF}
              className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Download className="h-4 w-4 ml-2" />
              تصدير PDF
            </button>
            
            <button
              onClick={onShareWhatsApp}
              className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Share2 className="h-4 w-4 ml-2" />
              مشاركة واتساب
            </button>
            
            <button
              onClick={onCopyDetails}
              className="flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Copy className="h-4 w-4 ml-2" />
              نسخ التفاصيل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
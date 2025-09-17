import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Eye, 
  Edit, 
  Trash2, 
  Download, 
  Share2, 
  Copy, 
  ArrowUpRight, 
  ArrowDownLeft,
  Clock,
  CheckCircle,
  AlertCircle,
  Star,
  Sparkles,
  MessageCircle,
  ExternalLink
} from 'lucide-react';
import { Transaction, Line, Wallet } from '../../types';
import { formatDate, formatCurrency, formatTimeAgo } from '../../utils/dateUtils';
import { ShortUrlDisplay } from '../ShortUrl/ShortUrlDisplay';

interface TransactionCardProps {
  transaction: Transaction;
  line?: Line;
  wallet?: Wallet;
  isToday?: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onExportPDF: () => void;
  onShareWhatsApp: () => void;
  onCopyDetails: () => void;
  onShare?: () => void;
}

export function TransactionCard({
  transaction,
  line,
  wallet,
  isToday,
  onView,
  onEdit,
  onDelete,
  onExportPDF,
  onShareWhatsApp,
  onCopyDetails,
  onShare
}: TransactionCardProps) {
  const isWithdraw = transaction.type === 'withdraw';
  const isDelivered = transaction.deliveryStatus === 'delivered';

  return (
    <div className={`bg-white rounded-xl shadow-sm border hover:shadow-md transition-all duration-300 overflow-hidden ${
      isToday ? 'ring-2 ring-green-200 bg-gradient-to-r from-green-50 to-blue-50' : ''
    }`}>
      {/* Header with today indicator */}
      {isToday && (
        <div className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-4 py-2 text-sm font-medium flex items-center animate-pulse">
          <Sparkles className="h-4 w-4 ml-2 animate-spin" />
          عملية اليوم 🔥
        </div>
      )}
      
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              isWithdraw ? 'bg-red-100' : 'bg-green-100'
            }`}>
              {isWithdraw ? (
                <ArrowUpRight className="h-6 w-6 text-red-600 font-bold" />
              ) : (
                <ArrowDownLeft className="h-6 w-6 text-green-600 font-bold" />
              )}
            </div>
            
            <div>
              <h3 className="font-bold text-gray-900 flex items-center">
                {isWithdraw ? '📤 سحب' : '📥 إيداع'}
                <span className="mr-2 text-sm text-gray-500">#{transaction.id.slice(-6)}</span>
              </h3>
              <p className="text-sm text-gray-500">
                {line?.phoneNumber} • {wallet?.name}
              </p>
            </div>
          </div>
          
          <div className="text-left">
            <div className="text-lg font-bold text-gray-900">
              {formatCurrency(transaction.amount)}
            </div>
            <div className="text-sm text-gray-500">
              عمولة: {formatCurrency(transaction.commission)}
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">العميل: </span>
              <span className="font-medium">{transaction.customerName}</span>
            </div>
            {transaction.customerWalletNumber && (
              <div>
                <span className="text-gray-600">الرقم: </span>
                <span className="font-medium" dir="ltr">{transaction.customerWalletNumber}</span>
              </div>
            )}
          </div>
        </div>

        {/* Amount Details */}
        <div className="bg-blue-50 rounded-lg p-3 mb-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-gray-600">المبلغ المطلوب</div>
              <div className="font-bold text-blue-900">{formatCurrency(transaction.amount)}</div>
            </div>
            <div>
              <div className="text-gray-600">يستلم العميل</div>
              <div className="font-bold text-green-600">{formatCurrency(transaction.customerReceives)}</div>
            </div>
          </div>
        </div>

        {/* Status and Time */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            {isDelivered ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <Clock className="h-5 w-5 text-yellow-500" />
            )}
            <span className={`text-sm font-medium ${
              isDelivered ? 'text-green-700' : 'text-yellow-700'
            }`}>
              {isDelivered ? 'تم التسليم' : 'لم يتم التسليم'}
            </span>
          </div>
          
          <div className={`text-xs ${isToday ? 'text-green-600 font-medium' : 'text-gray-500'}`}>
            {formatTimeAgo(transaction.createdAt)}
            {isToday && ' ⚡'}
          </div>
        </div>

        {/* Short URL Display */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-700 font-medium">الرابط القصير:</span>
            <ShortUrlDisplay 
              transactionId={transaction.id} 
              className="flex-1 justify-end"
              showLabel={false}
            />
          </div>
        </div>

        {/* Notes */}
        {transaction.notes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <div className="flex items-start">
              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 ml-2 flex-shrink-0" />
              <div className="text-sm text-yellow-800">{transaction.notes}</div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
          <button
            onClick={onView}
            className="flex items-center justify-center px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm"
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">عرض</span>
          </button>

          <Link
            to={`/transaction/${transaction.id}`}
            className="flex items-center justify-center px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors text-sm"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">رابط</span>
          </Link>
          
          <button
            onClick={onEdit}
            className="flex items-center justify-center px-3 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm"
          >
            <Edit className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">تعديل</span>
          </button>
          
          <button
            onClick={onDelete}
            className="flex items-center justify-center px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">حذف</span>
          </button>
          
          <button
            onClick={onExportPDF}
            className="flex items-center justify-center px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">PDF</span>
          </button>
          
          <button
            onClick={onShare || onShareWhatsApp}
            className="flex items-center justify-center px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">مشاركة</span>
          </button>
          
          <button
            onClick={onCopyDetails}
            className="flex items-center justify-center px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors text-sm"
          >
            <Copy className="h-4 w-4" />
            <span className="hidden sm:inline mr-1">نسخ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
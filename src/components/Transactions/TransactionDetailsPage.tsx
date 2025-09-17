import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Download, 
  Share2, 
  Copy, 
  Calendar, 
  User, 
  Phone, 
  CreditCard, 
  DollarSign,
  MessageCircle,
  QrCode,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Transaction, Line, Wallet } from '../../types';
import { formatDate, formatCurrency } from '../../utils/dateUtils';
import { 
  exportTransactionToPDF, 
  generateWhatsAppLink, 
  copyTransactionDetails,
  generateQRCode,
  generateShareableLink
} from '../../utils/export';
import { showSuccess, showError } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';

export function TransactionDetailsPage() {
  const { transactionId } = useParams<{ transactionId: string }>();
  const navigate = useNavigate();
  const { currentUser, loading: authLoading } = useAuth();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [line, setLine] = useState<Line | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string>('');

  useEffect(() => {
    if (transactionId && !authLoading) {
      if (!currentUser) {
        navigate('/');
        return;
      }
      loadTransactionDetails();
    }
  }, [transactionId, currentUser, authLoading, navigate]);

  useEffect(() => {
    if (transaction && line && wallet) {
      generateQR();
    }
  }, [transaction, line, wallet]);

  const loadTransactionDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load transaction
      const transactionRef = ref(database, `transactions/${transactionId}`);
      const transactionSnapshot = await get(transactionRef);
      
      if (!transactionSnapshot.exists()) {
        setError('العملية غير موجودة');
        return;
      }

      const transactionData = { ...transactionSnapshot.val(), id: transactionId };
      setTransaction(transactionData);

      // Load line
      const lineRef = ref(database, `lines/${transactionData.lineId}`);
      const lineSnapshot = await get(lineRef);
      
      if (lineSnapshot.exists()) {
        const lineData = { ...lineSnapshot.val(), id: transactionData.lineId };
        setLine(lineData);

        // Load wallet
        const walletRef = ref(database, `wallets/${lineData.walletId}`);
        const walletSnapshot = await get(walletRef);
        
        if (walletSnapshot.exists()) {
          const walletData = { ...walletSnapshot.val(), id: lineData.walletId };
          setWallet(walletData);
        }
      }
    } catch (error) {
      console.error('Error loading transaction details:', error);
      setError('حدث خطأ أثناء تحميل تفاصيل العملية');
    } finally {
      setLoading(false);
    }
  };

  const generateQR = async () => {
    if (!transaction) return;
    
    try {
      const shareUrl = await generateShareableLink(transaction.id);
      const qr = await generateQRCode(shareUrl);
      setQrCode(qr);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  };

  const handleExportPDF = async () => {
    if (!transaction || !line || !wallet) return;

    try {
      await exportTransactionToPDF(transaction, line, wallet);
      showSuccess('تم تصدير ملف PDF بنجاح');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showError('حدث خطأ أثناء تصدير ملف PDF');
    }
  };

  const handleShareWhatsApp = async () => {
    if (!transaction || !line || !wallet) return;

    try {
      const whatsappUrl = await generateWhatsAppLink(transaction, line, wallet);
      window.open(whatsappUrl, '_blank');
    } catch (error) {
      console.error('Error sharing WhatsApp:', error);
      showError('حدث خطأ أثناء مشاركة الرابط');
    }
  };

  const handleCopyDetails = async () => {
    if (!transaction || !line || !wallet) return;

    try {
      await copyTransactionDetails(transaction, line, wallet);
      showSuccess('تم نسخ التفاصيل بنجاح');
    } catch (error) {
      console.error('Error copying details:', error);
      showError('حدث خطأ أثناء نسخ التفاصيل');
    }
  };

  const handleCopyLink = async () => {
    if (!transaction) return;

    try {
      const shareUrl = await generateShareableLink(transaction.id);
      await navigator.clipboard.writeText(shareUrl);
      showSuccess('تم نسخ الرابط القصير بنجاح');
    } catch (error) {
      console.error('Error copying link:', error);
      showError('حدث خطأ أثناء نسخ الرابط');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">
            {authLoading ? 'جاري التحقق من الهوية...' : 'جاري تحميل تفاصيل العملية...'}
          </p>
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">خطأ</h2>
          <p className="text-gray-600 mb-6">{error || 'العملية غير موجودة'}</p>
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    );
  }

  const isWithdraw = transaction.type === 'withdraw';
  const isDelivered = transaction.deliveryStatus === 'delivered';

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/')}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="h-5 w-5 ml-2" />
              العودة
            </button>
            
            <h1 className="text-xl font-semibold text-gray-900">تفاصيل العملية</h1>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportPDF}
                className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-900 transition-colors"
                title="تصدير PDF"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-900 transition-colors"
                title="مشاركة واتساب"
              >
                <MessageCircle className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          {/* Transaction Header */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-8 text-center border-b">
            <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium mb-4 ${
              isWithdraw 
                ? 'bg-red-100 text-red-800' 
                : 'bg-green-100 text-green-800'
            }`}>
              {isWithdraw ? 'عملية سحب' : 'عملية إيداع'}
            </div>
            <div className="text-4xl font-bold text-gray-900 mb-2">
              {formatCurrency(transaction.amount)}
            </div>
            <div className="text-lg text-gray-600">
              رقم العملية: #{transaction.id}
            </div>
          </div>

          <div className="p-8 space-y-8">
            {/* Amount Breakdown */}
            <div className="bg-blue-50 rounded-lg p-6">
              <h3 className="font-semibold text-blue-900 mb-4 text-lg">تفاصيل المبلغ</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2">
                  <span className="text-blue-700 text-lg">المبلغ المطلوب:</span>
                  <span className="font-bold text-blue-900 text-xl">{formatCurrency(transaction.amount)}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-blue-700 text-lg">العمولة:</span>
                  <span className="font-bold text-red-600 text-xl">-{formatCurrency(transaction.commission)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-t border-blue-200 pt-3">
                  <span className="font-bold text-blue-900 text-lg">يستلم العميل:</span>
                  <span className="font-bold text-green-600 text-2xl">{formatCurrency(transaction.customerReceives)}</span>
                </div>
              </div>
            </div>

            {/* Line and Wallet Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex items-center mb-4">
                  <Phone className="h-6 w-6 text-gray-400 ml-3" />
                  <span className="font-semibold text-gray-700 text-lg">معلومات الخط</span>
                </div>
                <div className="space-y-2 text-base">
                  <div className="flex justify-between">
                    <span className="text-gray-600">رقم الهاتف:</span>
                    <span className="font-medium" dir="ltr">{line?.phoneNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">المالك:</span>
                    <span className="font-medium">{line?.owner.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">الرقم القومي:</span>
                    <span className="font-medium" dir="ltr">{line?.owner.nationalId}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex items-center mb-4">
                  <CreditCard className="h-6 w-6 text-gray-400 ml-3" />
                  <span className="font-semibold text-gray-700 text-lg">معلومات المحفظة</span>
                </div>
                <div className="space-y-2 text-base">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">الاسم:</span>
                    <div className="flex items-center">
                      <span 
                        className="w-4 h-4 rounded-full ml-2"
                        style={{ backgroundColor: wallet?.color }}
                      ></span>
                      <span className="font-medium">{wallet?.name}</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">الأيقونة:</span>
                    <span className="font-medium">{wallet?.icon}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Info */}
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center mb-4">
                <User className="h-6 w-6 text-gray-400 ml-3" />
                <span className="font-semibold text-gray-700 text-lg">معلومات العميل</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-base">
                <div className="flex justify-between">
                  <span className="text-gray-600">الاسم:</span>
                  <span className="font-medium">{transaction.customerName}</span>
                </div>
                {transaction.customerWalletNumber && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">رقم المحفظة:</span>
                    <span className="font-medium" dir="ltr">{transaction.customerWalletNumber}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Status and Date */}
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center mb-4">
                <Calendar className="h-6 w-6 text-gray-400 ml-3" />
                <span className="font-semibold text-gray-700 text-lg">معلومات العملية</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-base">
                <div className="flex justify-between">
                  <span className="text-gray-600">التاريخ:</span>
                  <span className="font-medium">{formatDate(transaction.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">حالة التسليم:</span>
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
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <h4 className="font-semibold text-yellow-900 mb-3 text-lg">ملاحظات</h4>
                <p className="text-yellow-800">{transaction.notes}</p>
              </div>
            )}

            {/* QR Code Section */}
            {qrCode && (
              <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
                <h4 className="font-semibold text-gray-900 mb-4 text-lg flex items-center justify-center">
                  <QrCode className="h-5 w-5 ml-2" />
                  رمز QR للمشاركة السريعة
                </h4>
                <div className="bg-white p-4 rounded-lg border inline-block">
                  <img src={qrCode} alt="QR Code" className="w-32 h-32" />
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  يمكن مسح هذا الرمز لمشاركة العملية بسرعة
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t">
              <button
                onClick={handleExportPDF}
                className="flex items-center justify-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Download className="h-5 w-5 ml-2" />
                تصدير PDF
              </button>
              
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <MessageCircle className="h-5 w-5 ml-2" />
                مشاركة واتساب
              </button>
              
              <button
                onClick={handleCopyDetails}
                className="flex items-center justify-center px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Copy className="h-5 w-5 ml-2" />
                نسخ التفاصيل
              </button>

              <button
                onClick={handleCopyLink}
                className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Share2 className="h-5 w-5 ml-2" />
                نسخ الرابط
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

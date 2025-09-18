import { useState, useCallback, useEffect } from "react";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { X, Share2, Copy, MessageCircle, Link, QrCode } from "lucide-react";
import { Transaction, Line, Wallet } from "../../types";
import { formatDate, formatCurrency } from "../../utils/dateUtils";
import { generateQRCode } from "../../utils/export";
import { showSuccess, showError } from "../../utils/toast";

interface TransactionShareModalProps {
  transaction: Transaction;
  line: Line;
  wallet: Wallet;
  onClose: () => void;
}

export function TransactionShareModal({
  transaction,
  line,
  wallet,
  onClose,
}: TransactionShareModalProps) {
  const [qrCode, setQrCode] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [shareText, setShareText] = useState<string>("");
  const [shareUrl, setShareUrl] = useState<string>("");

  // Handle ESC key for modal
  useEscapeKey(() => {
    onClose();
  }, true);

  const generateShareUrl = useCallback(async () => {
    try {
      // Import the function here to avoid circular dependencies
      const { generateShareableLink } = await import("../../utils/export");
      return await generateShareableLink(transaction.id);
    } catch (error) {
      console.error("Error generating short URL:", error);
      // Fallback to long URL
      const baseUrl = window.location.origin;
      return `${baseUrl}/transaction/${transaction.id}`;
    }
  }, [transaction.id]);

  const generateShareText = useCallback(async () => {
    const typeText = transaction.type === "withdraw" ? "سحب" : "إيداع";
    const shareUrl = await generateShareUrl();

    return `
🏦 تفاصيل العملية

📱 الخط: ${line.phoneNumber}
💳 المحفظة: ${wallet.name}
📊 نوع العملية: ${typeText}
💰 المبلغ: ${formatCurrency(transaction.amount)}
💸 العمولة: ${formatCurrency(transaction.commission)}
✅ يستلم العميل: ${formatCurrency(transaction.customerReceives)}
👤 اسم العميل: ${transaction.customerName}
📞 رقم العميل: ${transaction.customerWalletNumber || "غير محدد"}
📅 التاريخ: ${formatDate(transaction.createdAt)}
📋 الحالة: ${
      transaction.deliveryStatus === "delivered"
        ? "تم التسليم ✅"
        : "لم يتم التسليم ⏳"
    }
${transaction.notes ? `📝 ملاحظات: ${transaction.notes}` : ""}

🔗 رابط التفاصيل: ${shareUrl}

نظام إدارة المحافظ 💼
    `.trim();
  }, [transaction, line, wallet, generateShareUrl]);

  const initializeShare = useCallback(async () => {
    setLoading(true);
    try {
      const url = await generateShareUrl();
      setShareUrl(url);

      const text = await generateShareText();
      setShareText(text);

      const qr = await generateQRCode(url);
      setQrCode(qr);
    } catch (error) {
      console.error("Error initializing share:", error);
    } finally {
      setLoading(false);
    }
  }, [generateShareUrl, generateShareText]);

  useEffect(() => {
    initializeShare();
  }, [initializeShare]);


  const handleWhatsAppShare = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, "_blank");
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      showSuccess("تم نسخ النص بنجاح");
    } catch {
      showError("فشل في نسخ النص");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showSuccess("تم نسخ الرابط القصير بنجاح");
    } catch {
      showError("فشل في نسخ الرابط");
    }
  };

  const handleTelegramShare = () => {
    const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
      shareUrl
    )}&text=${encodeURIComponent(shareText)}`;
    window.open(telegramUrl, "_blank");
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold flex items-center">
            <Share2 className="h-5 w-5 ml-2" />
            مشاركة العملية
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Transaction Summary */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border">
            <div className="text-center">
              <div
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mb-2 ${
                  transaction.type === "withdraw"
                    ? "bg-red-100 text-red-800"
                    : "bg-green-100 text-green-800"
                }`}
              >
                {transaction.type === "withdraw" ? "📤 سحب" : "📥 إيداع"}
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {formatCurrency(transaction.amount)}
              </div>
              <div className="text-sm text-gray-600">
                {line.phoneNumber} • {wallet.name}
              </div>
            </div>
          </div>

          {/* QR Code */}
          <div className="text-center">
            <h4 className="font-medium text-gray-900 mb-3 flex items-center justify-center">
              <QrCode className="h-4 w-4 ml-2" />
              رمز QR للمشاركة السريعة
            </h4>
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : qrCode ? (
              <div className="bg-white p-4 rounded-lg border inline-block">
                <img src={qrCode} alt="QR Code" className="w-32 h-32" />
              </div>
            ) : (
              <div className="text-gray-500">فشل في إنشاء رمز QR</div>
            )}
          </div>

          {/* Share Options */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">خيارات المشاركة:</h4>

            <button
              onClick={handleWhatsAppShare}
              className="w-full flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <MessageCircle className="h-5 w-5 ml-2" />
              مشاركة عبر واتساب
            </button>

            <button
              onClick={handleTelegramShare}
              className="w-full flex items-center justify-center px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Share2 className="h-5 w-5 ml-2" />
              مشاركة عبر تليجرام
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleCopyText}
                className="flex items-center justify-center px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Copy className="h-4 w-4 ml-2" />
                نسخ النص
              </button>

              <button
                onClick={handleCopyLink}
                className="flex items-center justify-center px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Link className="h-4 w-4 ml-2" />
                نسخ الرابط
              </button>
            </div>
          </div>

          {/* Preview Text */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">معاينة النص:</h4>
            <div className="text-sm text-gray-700 whitespace-pre-line max-h-32 overflow-y-auto">
              {shareText}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

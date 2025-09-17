import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { getOriginalUrl } from '../../utils/urlShortener';

export function ShortUrlRedirect() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (shortCode) {
      handleRedirect();
    }
  }, [shortCode]);

  const handleRedirect = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!shortCode) {
        setError('رمز الرابط غير صحيح');
        return;
      }

      const originalUrl = await getOriginalUrl(shortCode);
      
      if (!originalUrl) {
        setError('الرابط غير موجود أو منتهي الصلاحية');
        return;
      }

      // Extract transaction ID from original URL
      const transactionIdMatch = originalUrl.match(/\/transaction\/([^/?]+)/);
      if (transactionIdMatch) {
        const transactionId = transactionIdMatch[1];
        navigate(`/transaction/${transactionId}`, { replace: true });
      } else {
        // Fallback: redirect to original URL
        window.location.href = originalUrl;
      }
    } catch (error) {
      console.error('Error redirecting:', error);
      setError('حدث خطأ أثناء إعادة التوجيه');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center max-w-md mx-auto p-6">
          <Loader2 className="h-16 w-16 animate-spin text-blue-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">جاري إعادة التوجيه...</h2>
          <p className="text-gray-600">يتم تحميل تفاصيل العملية</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">خطأ في الرابط</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/')}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              العودة للرئيسية
            </button>
            <button
              onClick={handleRedirect}
              className="w-full bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center"
            >
              <ExternalLink className="h-4 w-4 ml-2" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
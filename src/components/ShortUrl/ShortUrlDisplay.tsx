import React, { useState, useEffect } from 'react';
import { Link2, Copy, ExternalLink, Loader2 } from 'lucide-react';
import { createShortUrl } from '../../utils/urlShortener';
import { showSuccess, showError } from '../../utils/toast';

interface ShortUrlDisplayProps {
  transactionId: string;
  className?: string;
  showLabel?: boolean;
}

export function ShortUrlDisplay({ 
  transactionId, 
  className = '', 
  showLabel = true 
}: ShortUrlDisplayProps) {
  const [shortUrl, setShortUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    generateShortUrl();
  }, [transactionId]);

  const generateShortUrl = async () => {
    try {
      setLoading(true);
      const url = await createShortUrl(transactionId);
      setShortUrl(url);
    } catch (error) {
      console.error('Error generating short URL:', error);
      // Fallback to long URL
      setShortUrl(`${window.location.origin}/transaction/${transactionId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      showSuccess('تم نسخ الرابط بنجاح');
    } catch (error) {
      showError('فشل في نسخ الرابط');
    }
  };

  const handleOpenUrl = () => {
    window.open(shortUrl, '_blank');
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
        {showLabel && <span className="text-sm text-gray-500">جاري إنشاء الرابط...</span>}
      </div>
    );
  }

  const shortCode = shortUrl.split('/s/')[1] || shortUrl.split('/').pop();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-1 bg-gray-50 rounded-lg px-2 py-1">
        <Link2 className="h-3 w-3 text-gray-400" />
        <span className="text-xs font-mono text-gray-600" dir="ltr">
          {shortCode ? `/s/${shortCode}` : 'رابط طويل'}
        </span>
      </div>
      
      <div className="flex items-center gap-1">
        <button
          onClick={handleCopyUrl}
          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
          title="نسخ الرابط"
        >
          <Copy className="h-3 w-3" />
        </button>
        
        <button
          onClick={handleOpenUrl}
          className="p-1 text-gray-400 hover:text-green-600 transition-colors"
          title="فتح الرابط"
        >
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { 
  Link2, 
  Copy, 
  Trash2, 
  Eye, 
  Calendar, 
  BarChart3,
  ExternalLink,
  Search,
  Filter
} from 'lucide-react';
import { ref, get } from 'firebase/database';
import { database } from '../../lib/firebase';
import { formatDate } from '../../utils/dateUtils';
import { deleteShortUrl } from '../../utils/urlShortener';
import { showSuccess, showError } from '../../utils/toast';
import { ShortUrl } from '../../types';

export function ShortUrlManager() {
  const [shortUrls, setShortUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'clicks'>('date');

  useEffect(() => {
    loadShortUrls();
  }, []);

  const loadShortUrls = async () => {
    try {
      setLoading(true);
      const shortUrlsRef = ref(database, 'shortUrls');
      const snapshot = await get(shortUrlsRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const urlsList = Object.entries(data).map(([id, url]: [string, any]) => ({
          ...url,
          id
        })) as ShortUrl[];
        
        setShortUrls(urlsList);
      }
    } catch (error) {
      console.error('Error loading short URLs:', error);
      showError('فشل في تحميل الروابط القصيرة');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyShortUrl = async (shortCode: string) => {
    try {
      const shortUrl = `${window.location.origin}/s/${shortCode}`;
      await navigator.clipboard.writeText(shortUrl);
      showSuccess('تم نسخ الرابط القصير بنجاح');
    } catch (error) {
      showError('فشل في نسخ الرابط');
    }
  };

  const handleDeleteShortUrl = async (shortCode: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الرابط القصير؟')) {
      return;
    }

    try {
      await deleteShortUrl(shortCode);
      setShortUrls(prev => prev.filter(url => url.shortCode !== shortCode));
      showSuccess('تم حذف الرابط القصير بنجاح');
    } catch (error) {
      showError('فشل في حذف الرابط القصير');
    }
  };

  const filteredUrls = shortUrls
    .filter(url => 
      url.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      url.shortCode.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'date') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      } else {
        return b.clicks - a.clicks;
      }
    });

  const totalClicks = shortUrls.reduce((sum, url) => sum + url.clicks, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">إدارة الروابط القصيرة</h2>
          <p className="text-gray-600">إدارة ومراقبة الروابط القصيرة للمعاملات</p>
        </div>
        
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="flex items-center">
            <BarChart3 className="h-5 w-5 text-blue-600 ml-2" />
            <div>
              <div className="text-sm text-blue-600">إجمالي النقرات</div>
              <div className="text-2xl font-bold text-blue-900">{totalClicks}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="البحث برقم العملية أو الرمز القصير..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'clicks')}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="date">ترتيب حسب التاريخ</option>
              <option value="clicks">ترتيب حسب النقرات</option>
            </select>
          </div>
        </div>
      </div>

      {/* URLs List */}
      <div className="bg-white rounded-lg border overflow-hidden">
        {filteredUrls.length === 0 ? (
          <div className="text-center py-12">
            <Link2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد روابط قصيرة</h3>
            <p className="text-gray-600">لم يتم إنشاء أي روابط قصيرة بعد</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredUrls.map((url) => (
              <div key={url.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="bg-blue-100 rounded-lg p-2">
                        <Link2 className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">
                          /s/{url.shortCode}
                        </h3>
                        <p className="text-sm text-gray-600">
                          رقم العملية: #{url.transactionId.slice(-8)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="h-4 w-4 ml-2" />
                        {formatDate(url.createdAt)}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Eye className="h-4 w-4 ml-2" />
                        {url.clicks} نقرة
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <ExternalLink className="h-4 w-4 ml-2" />
                        <span className="truncate">{url.originalUrl}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mr-4">
                    <button
                      onClick={() => handleCopyShortUrl(url.shortCode)}
                      className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                      title="نسخ الرابط القصير"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    
                    <a
                      href={`/s/${url.shortCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                      title="فتح الرابط"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    
                    <button
                      onClick={() => handleDeleteShortUrl(url.shortCode)}
                      className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                      title="حذف الرابط"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 rounded-lg p-3">
              <Link2 className="h-6 w-6 text-blue-600" />
            </div>
            <div className="mr-4">
              <div className="text-2xl font-bold text-gray-900">{shortUrls.length}</div>
              <div className="text-sm text-gray-600">إجمالي الروابط</div>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center">
            <div className="bg-green-100 rounded-lg p-3">
              <Eye className="h-6 w-6 text-green-600" />
            </div>
            <div className="mr-4">
              <div className="text-2xl font-bold text-gray-900">{totalClicks}</div>
              <div className="text-sm text-gray-600">إجمالي النقرات</div>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 rounded-lg p-3">
              <BarChart3 className="h-6 w-6 text-purple-600" />
            </div>
            <div className="mr-4">
              <div className="text-2xl font-bold text-gray-900">
                {shortUrls.length > 0 ? Math.round(totalClicks / shortUrls.length) : 0}
              </div>
              <div className="text-sm text-gray-600">متوسط النقرات</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
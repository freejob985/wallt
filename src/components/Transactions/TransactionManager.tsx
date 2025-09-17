import React, { useState, useEffect } from 'react';
import { 
  Filter, 
  Download, 
  Share2, 
  Eye, 
  Edit, 
  Trash2, 
  Calendar,
  User,
  Phone,
  Search,
  FileText,
  Trash,
  AlertTriangle
} from 'lucide-react';
import { ref, get, set, remove } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Transaction, Line, Wallet } from '../../types';
import { TransactionCard } from './TransactionCard';
import { TransactionDetails } from './TransactionDetails';
import { TransactionShareModal } from './TransactionShareModal';
import { formatDate, formatCurrency, isDateToday } from '../../utils/dateUtils';
import { 
  exportTransactionToPDF, 
  exportTransactionsToExcel, 
  generateWhatsAppLink,
  copyTransactionDetails 
} from '../../utils/export';
import { showSuccess, showError, confirmDelete, confirmAction } from '../../utils/toast';

export function TransactionManager() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [filters, setFilters] = useState({
    type: '',
    customerName: '',
    customerWalletNumber: '',
    startDate: '',
    endDate: '',
    deliveryStatus: '',
    lineId: '',
    walletId: ''
  });
  
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterTransactions();
  }, [transactions, filters]);

  const loadData = async () => {
    try {
      // Load transactions
      const transactionsRef = ref(database, 'transactions');
      const transactionsSnapshot = await get(transactionsRef);
      if (transactionsSnapshot.exists()) {
        const transactionsData = transactionsSnapshot.val();
        const transactionsList = Object.keys(transactionsData).map(key => ({
          ...transactionsData[key],
          id: key
        }));
        setTransactions(transactionsList.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }

      // Load lines
      const linesRef = ref(database, 'lines');
      const linesSnapshot = await get(linesRef);
      if (linesSnapshot.exists()) {
        const linesData = linesSnapshot.val();
        const linesList = Object.keys(linesData).map(key => ({
          ...linesData[key],
          id: key
        }));
        setLines(linesList);
      }

      // Load wallets
      const walletsRef = ref(database, 'wallets');
      const walletsSnapshot = await get(walletsRef);
      if (walletsSnapshot.exists()) {
        const walletsData = walletsSnapshot.val();
        const walletsList = Object.keys(walletsData).map(key => ({
          ...walletsData[key],
          id: key
        }));
        setWallets(walletsList);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      showError('حدث خطأ أثناء تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const filterTransactions = () => {
    let filtered = transactions;

    // Apply filters
    if (filters.type) {
      filtered = filtered.filter(t => t.type === filters.type);
    }
    
    if (filters.customerName) {
      filtered = filtered.filter(t => 
        t.customerName.toLowerCase().includes(filters.customerName.toLowerCase())
      );
    }
    
    if (filters.customerWalletNumber) {
      filtered = filtered.filter(t => 
        t.customerWalletNumber?.includes(filters.customerWalletNumber)
      );
    }
    
    if (filters.startDate) {
      filtered = filtered.filter(t => 
        new Date(t.createdAt) >= new Date(filters.startDate)
      );
    }
    
    if (filters.endDate) {
      filtered = filtered.filter(t => 
        new Date(t.createdAt) <= new Date(filters.endDate + 'T23:59:59')
      );
    }
    
    if (filters.deliveryStatus) {
      filtered = filtered.filter(t => t.deliveryStatus === filters.deliveryStatus);
    }
    
    if (filters.lineId) {
      filtered = filtered.filter(t => t.lineId === filters.lineId);
    }
    
    if (filters.walletId) {
      const walletLines = lines.filter(l => l.walletId === filters.walletId);
      const walletLineIds = walletLines.map(l => l.id);
      filtered = filtered.filter(t => walletLineIds.includes(t.lineId));
    }

    // Update pagination
    setPagination(prev => ({
      ...prev,
      total: filtered.length
    }));

    // Apply pagination
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    filtered = filtered.slice(startIndex, endIndex);

    setFilteredTransactions(filtered);
  };

  const getLineById = (lineId: string) => {
    return lines.find(l => l.id === lineId);
  };

  const getWalletByLineId = (lineId: string) => {
    const line = getLineById(lineId);
    if (!line) return undefined;
    return wallets.find(w => w.id === line.walletId);
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    const confirmed = await confirmDelete(
      'حذف العملية',
      'هل أنت متأكد من حذف هذه العملية؟'
    );
    if (!confirmed) return;

    try {
      await remove(ref(database, `transactions/${transactionId}`));
      showSuccess('تم حذف العملية بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error deleting transaction:', error);
      showError('حدث خطأ أثناء حذف العملية');
    }
  };

  const handleDeleteAllTransactions = async () => {
    const confirmed = await confirmAction(
      'حذف جميع العمليات',
      'هل أنت متأكد من حذف جميع العمليات؟ هذا الإجراء لا يمكن التراجع عنه!',
      'حذف الكل'
    );
    if (!confirmed) return;

    // Double confirmation
    const doubleConfirmed = await confirmAction(
      'تأكيد نهائي',
      'هذا تأكيد نهائي. سيتم حذف جميع العمليات نهائياً.',
      'حذف نهائي'
    );
    if (!doubleConfirmed) return;

    try {
      await set(ref(database, 'transactions'), null);
      showSuccess('تم حذف جميع العمليات بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error deleting all transactions:', error);
      showError('حدث خطأ أثناء حذف العمليات');
    }
  };

  const handleExportPDF = async (transaction: Transaction) => {
    try {
      const line = getLineById(transaction.lineId);
      const wallet = getWalletByLineId(transaction.lineId);
      if (!line || !wallet) {
        showError('لم يتم العثور على بيانات الخط أو المحفظة');
        return;
      }
      
      await exportTransactionToPDF(transaction, line, wallet);
      showSuccess('تم تصدير ملف PDF بنجاح');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      showError('حدث خطأ أثناء تصدير ملف PDF');
    }
  };

  const handleExportExcel = () => {
    try {
      exportTransactionsToExcel(filteredTransactions, lines, wallets);
      showSuccess('تم تصدير ملف Excel بنجاح');
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showError('حدث خطأ أثناء تصدير ملف Excel');
    }
  };

  const handleShareWhatsApp = (transaction: Transaction) => {
    try {
      const line = getLineById(transaction.lineId);
      const wallet = getWalletByLineId(transaction.lineId);
      if (!line || !wallet) {
        showError('لم يتم العثور على بيانات الخط أو المحفظة');
        return;
      }
      
      const whatsappUrl = generateWhatsAppLink(transaction, line, wallet);
      window.open(whatsappUrl, '_blank');
    } catch (error) {
      console.error('Error sharing WhatsApp:', error);
      showError('حدث خطأ أثناء مشاركة الرابط');
    }
  };

  const handleCopyDetails = async (transaction: Transaction) => {
    try {
      const line = getLineById(transaction.lineId);
      const wallet = getWalletByLineId(transaction.lineId);
      if (!line || !wallet) {
        showError('لم يتم العثور على بيانات الخط أو المحفظة');
        return;
      }
      
      await copyTransactionDetails(transaction, line, wallet);
      showSuccess('تم نسخ التفاصيل بنجاح');
    } catch (error) {
      console.error('Error copying details:', error);
      showError('حدث خطأ أثناء نسخ التفاصيل');
    }
  };

  const handleShowShareModal = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowShareModal(true);
  };

  const resetFilters = () => {
    setFilters({
      type: '',
      customerName: '',
      customerWalletNumber: '',
      startDate: '',
      endDate: '',
      deliveryStatus: '',
      lineId: '',
      walletId: ''
    });
    setPagination(prev => ({ ...prev, page: 1 }));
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">إدارة العمليات</h2>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
          >
            <Download className="h-4 w-4 ml-2" />
            تصدير Excel
          </button>
          
          <button
            onClick={handleDeleteAllTransactions}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center"
          >
            <Trash className="h-4 w-4 ml-2" />
            حذف الكل
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع العملية</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({...filters, type: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع الأنواع</option>
              <option value="withdraw">سحب</option>
              <option value="deposit">إيداع</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">اسم العميل</label>
            <input
              type="text"
              value={filters.customerName}
              onChange={(e) => setFilters({...filters, customerName: e.target.value})}
              placeholder="البحث بالاسم..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              dir="rtl"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">رقم العميل</label>
            <input
              type="text"
              value={filters.customerWalletNumber}
              onChange={(e) => setFilters({...filters, customerWalletNumber: e.target.value})}
              placeholder="رقم المحفظة..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">المحفظة</label>
            <select
              value={filters.walletId}
              onChange={(e) => setFilters({...filters, walletId: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع المحافظ</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الخط</label>
            <select
              value={filters.lineId}
              onChange={(e) => setFilters({...filters, lineId: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع الخطوط</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.phoneNumber}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">حالة التسليم</label>
            <select
              value={filters.deliveryStatus}
              onChange={(e) => setFilters({...filters, deliveryStatus: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع الحالات</option>
              <option value="delivered">تم التسليم</option>
              <option value="pending">لم يتم التسليم</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex justify-between items-center mt-4 pt-4 border-t">
          <div className="text-sm text-gray-600">
            عرض {filteredTransactions.length} من أصل {pagination.total} عملية
          </div>
          
          <button
            onClick={resetFilters}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            إعادة تعيين الفلاتر
          </button>
        </div>
      </div>

      {/* Transactions List */}
      <div className="space-y-4">
        {filteredTransactions.map((transaction) => {
          const line = getLineById(transaction.lineId);
          const wallet = getWalletByLineId(transaction.lineId);
          
          return (
            <TransactionCard
              key={transaction.id}
              transaction={transaction}
              line={line}
              wallet={wallet}
              isToday={isDateToday(transaction.createdAt)}
              onView={() => {
                setSelectedTransaction(transaction);
                setShowDetails(true);
              }}
              onEdit={() => {
                // TODO: Implement edit
              }}
              onDelete={() => handleDeleteTransaction(transaction.id)}
              onExportPDF={() => handleExportPDF(transaction)}
              onShare={() => handleShowShareModal(transaction)}
              onShareWhatsApp={() => handleShareWhatsApp(transaction)}
              onCopyDetails={() => handleCopyDetails(transaction)}
            />
          );
        })}
      </div>

      {filteredTransactions.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد عمليات</h3>
          <p className="text-gray-500">لم يتم العثور على عمليات تطابق الفلاتر المحددة</p>
        </div>
      )}

      {/* Pagination */}
      {pagination.total > pagination.limit && (
        <div className="flex justify-center items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
            disabled={pagination.page === 1}
            className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            السابق
          </button>
          
          <span className="px-4 py-2 text-sm text-gray-600">
            صفحة {pagination.page} من {Math.ceil(pagination.total / pagination.limit)}
          </span>
          
          <button
            onClick={() => setPagination(prev => ({ 
              ...prev, 
              page: Math.min(Math.ceil(pagination.total / pagination.limit), prev.page + 1) 
            }))}
            disabled={pagination.page >= Math.ceil(pagination.total / pagination.limit)}
            className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            التالي
          </button>
        </div>
      )}

      {/* Transaction Details Modal */}
      {showDetails && selectedTransaction && (
        <TransactionDetails
          transaction={selectedTransaction}
          line={getLineById(selectedTransaction.lineId)}
          wallet={getWalletByLineId(selectedTransaction.lineId)}
          onClose={() => {
            setShowDetails(false);
            setSelectedTransaction(null);
          }}
          onExportPDF={() => handleExportPDF(selectedTransaction)}
          onShareWhatsApp={() => handleShareWhatsApp(selectedTransaction)}
          onCopyDetails={() => handleCopyDetails(selectedTransaction)}
        />
      )}

      {/* Transaction Share Modal */}
      {showShareModal && selectedTransaction && (
        <TransactionShareModal
          transaction={selectedTransaction}
          line={getLineById(selectedTransaction.lineId)!}
          wallet={getWalletByLineId(selectedTransaction.lineId)!}
          onClose={() => {
            setShowShareModal(false);
            setSelectedTransaction(null);
          }}
        />
      )}
    </div>
  );
}
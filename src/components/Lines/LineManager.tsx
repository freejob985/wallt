import { useState, useEffect, useCallback } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Plus, Filter, Star, Grid3X3, Search } from 'lucide-react';
import { ref, get, set, push, remove } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Line, Wallet, CommissionRule, Transaction } from '../../types';
import { LineCard } from './LineCard';
import { LineForm } from './LineForm';
import { TransactionForm } from '../Transactions/TransactionForm';
import { defaultCommissionRules, calculateCommission } from '../../utils/commission';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';
import { isDateToday, isDateThisMonth, isDateThisYear } from '../../utils/dateUtils';

export function LineManager() {
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>([]);
  const [filteredLines, setFilteredLines] = useState<Line[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<string>('');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingLine, setEditingLine] = useState<Line | null>(null);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [selectedLineForTransaction, setSelectedLineForTransaction] = useState<Line | null>(null);
  const [loading, setLoading] = useState(true);

  // Handle ESC key for modals
  useEscapeKey(() => {
    if (showForm) {
      setShowForm(false);
      setEditingLine(null);
    }
    if (showTransactionForm) {
      setShowTransactionForm(false);
      setSelectedLineForTransaction(null);
    }
  }, showForm || showTransactionForm);
  const [itemsPerRow, setItemsPerRow] = useState(3);

  const gridClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5',
    6: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6'
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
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

      // Load transactions
      const transactionsRef = ref(database, 'transactions');
      const transactionsSnapshot = await get(transactionsRef);
      if (transactionsSnapshot.exists()) {
        const transactionsData = transactionsSnapshot.val();
        const transactionsList = Object.keys(transactionsData).map(key => ({
          ...transactionsData[key],
          id: key
        }));
        setTransactions(transactionsList);
      }

      // Load commission rules
      const rulesRef = ref(database, 'commissionRules');
      const rulesSnapshot = await get(rulesRef);
      if (rulesSnapshot.exists()) {
        const rulesData = rulesSnapshot.val();
        const rulesList = Object.keys(rulesData).map(key => ({
          ...rulesData[key],
          id: key
        }));
        setCommissionRules(rulesList);
      } else {
        // Initialize default commission rules
        const defaultRules = defaultCommissionRules.map((rule, index) => ({
          ...rule,
          id: `rule-${index}`,
          createdAt: new Date().toISOString()
        }));
        setCommissionRules(defaultRules);
        
        // Save to database
        const rulesRef = ref(database, 'commissionRules');
        const rulesToSave: Record<string, CommissionRule> = {};
        defaultRules.forEach(rule => {
          rulesToSave[rule.id] = rule;
        });
        await set(rulesRef, rulesToSave);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      showError('حدث خطأ أثناء تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const filterLines = useCallback(() => {
    let filtered = lines;
    
    if (selectedWallet) {
      filtered = filtered.filter(line => line.walletId === selectedWallet);
    }
    
    if (showStarredOnly) {
      filtered = filtered.filter(line => line.isStarred);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(line => 
        line.phoneNumber.includes(searchTerm) ||
        line.owner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        line.owner.nationalId.includes(searchTerm) ||
        line.owner.mobile.includes(searchTerm)
      );
    }
    
    // Sort starred lines first
    filtered.sort((a, b) => {
      if (a.isStarred && !b.isStarred) return -1;
      if (!a.isStarred && b.isStarred) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    
    setFilteredLines(filtered);
  }, [lines, selectedWallet, showStarredOnly, searchTerm]);

  useEffect(() => {
    filterLines();
  }, [filterLines]);

  const getWalletById = (walletId: string) => {
    return wallets.find(w => w.id === walletId);
  };

  const getLineStatistics = (lineId: string) => {
    const lineTransactions = transactions.filter(t => t.lineId === lineId);
    
    const todayTransactions = lineTransactions.filter(t => isDateToday(t.createdAt)).length;
    const monthlyTransactions = lineTransactions.filter(t => isDateThisMonth(t.createdAt)).length;
    const yearlyTransactions = lineTransactions.filter(t => isDateThisYear(t.createdAt)).length;
    const totalTransactions = lineTransactions.length;
    
    // Calculate current usage for limits
    const todayDeposits = lineTransactions
      .filter(t => isDateToday(t.createdAt) && t.type === 'deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const todayWithdraws = lineTransactions
      .filter(t => isDateToday(t.createdAt) && t.type === 'withdraw')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const monthlyDeposits = lineTransactions
      .filter(t => isDateThisMonth(t.createdAt) && t.type === 'deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const monthlyWithdraws = lineTransactions
      .filter(t => isDateThisMonth(t.createdAt) && t.type === 'withdraw')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      todayTransactions,
      monthlyTransactions,
      yearlyTransactions,
      totalTransactions,
      currentDailyDeposit: todayDeposits,
      currentDailyWithdraw: todayWithdraws,
      currentMonthlyDeposit: monthlyDeposits,
      currentMonthlyWithdraw: monthlyWithdraws
    };
  };

  const handleSaveLine = async (lineData: Omit<Line, 'id' | 'createdAt'>) => {
    try {
      const linesRef = ref(database, 'lines');
      
      if (editingLine) {
        // Update existing line
        await set(ref(database, `lines/${editingLine.id}`), {
          ...lineData,
          createdAt: editingLine.createdAt
        });
        showSuccess('تم تحديث الخط بنجاح');
      } else {
        // Add new line
        const newRef = push(linesRef);
        await set(newRef, {
          ...lineData,
          createdAt: new Date().toISOString()
        });
        showSuccess('تم إضافة الخط بنجاح');
      }
      
      setShowForm(false);
      setEditingLine(null);
      await loadData();
    } catch (error) {
      console.error('Error saving line:', error);
      showError('حدث خطأ أثناء حفظ الخط');
    }
  };

  const handleDeleteLine = async (lineId: string) => {
    const confirmed = await confirmDelete(
      'حذف الخط', 
      'هل أنت متأكد من حذف هذا الخط؟ سيتم حذف جميع العمليات المرتبطة به.'
    );
    if (!confirmed) return;
    
    try {
      // Delete line
      await remove(ref(database, `lines/${lineId}`));
      
      // Delete associated transactions
      const lineTransactions = transactions.filter(t => t.lineId === lineId);
      for (const transaction of lineTransactions) {
        await remove(ref(database, `transactions/${transaction.id}`));
      }
      
      showSuccess('تم حذف الخط بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error deleting line:', error);
      showError('حدث خطأ أثناء حذف الخط');
    }
  };

  const handleToggleStar = async (line: Line) => {
    try {
      await set(ref(database, `lines/${line.id}`), {
        ...line,
        isStarred: !line.isStarred
      });
      
      showSuccess(line.isStarred ? 'تم إلغاء تمييز الخط' : 'تم تمييز الخط');
      await loadData();
    } catch (error) {
      console.error('Error toggling star:', error);
      showError('حدث خطأ أثناء تحديث الخط');
    }
  };

  const handleNewTransaction = (line: Line) => {
    setSelectedLineForTransaction(line);
    setShowTransactionForm(true);
  };

  const handleSaveTransaction = async (transactionData: {
    lineId: string;
    type: 'withdraw' | 'deposit';
    amount: number;
    commission: number;
    customerReceives: number;
    customerWalletNumber: string;
    customerName: string;
    deliveryStatus: 'delivered' | 'pending';
    notes: string;
    createdAt: string;
  }) => {
    try {
      // إعادة حساب العمولة للتأكد من صحتها
      const recalculatedCommission = calculateCommission(
        transactionData.amount, 
        transactionData.type, 
        commissionRules
      );
      
      // استخدام العمولة المحسوبة مسبقاً أو إعادة الحساب
      const finalTransaction = {
        ...transactionData,
        commission: transactionData.commission || recalculatedCommission.commission,
        customerReceives: transactionData.customerReceives || recalculatedCommission.customerReceives
      };
      
      const transactionsRef = ref(database, 'transactions');
      const newRef = push(transactionsRef);
      
      const transaction = {
        ...finalTransaction,
        id: newRef.key,
        createdAt: new Date().toISOString(),
        createdBy: 'admin' // TODO: Get from auth context
      };
      
      await set(newRef, transaction);
      
      setShowTransactionForm(false);
      setSelectedLineForTransaction(null);
      showSuccess('تم حفظ العملية بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error saving transaction:', error);
      showError('حدث خطأ أثناء حفظ العملية');
    }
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
        <h2 className="text-2xl font-bold text-gray-900">إدارة الخطوط</h2>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center border rounded-lg">
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                onClick={() => setItemsPerRow(count)}
                className={`px-3 py-2 text-sm transition-colors ${
                  itemsPerRow === count
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="h-4 w-4 ml-2" />
            إضافة خط
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center">
            <Filter className="h-5 w-5 text-gray-400 ml-2" />
            <span className="text-sm font-medium text-gray-700">فلترة:</span>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث في الخطوط..."
              className="pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              dir="rtl"
            />
          </div>
          
          <select
            value={selectedWallet}
            onChange={(e) => setSelectedWallet(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">جميع المحافظ</option>
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </select>
          
          <button
            onClick={() => setShowStarredOnly(!showStarredOnly)}
            className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
              showStarredOnly
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-300 animate-pulse'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Star className={`h-4 w-4 ml-1 ${showStarredOnly ? 'fill-current' : ''}`} />
            الخطوط المميزة فقط {showStarredOnly && '⭐'}
          </button>
        </div>
      </div>

      {/* Lines Grid */}
      <div className={`grid ${gridClasses[itemsPerRow as keyof typeof gridClasses]} gap-4 lg:gap-6`}>
        {filteredLines.map((line) => (
          <LineCard
            key={line.id}
            line={line}
            wallet={getWalletById(line.walletId)}
            statistics={getLineStatistics(line.id)}
            onEdit={() => {
              setEditingLine(line);
              setShowForm(true);
            }}
            onDelete={() => handleDeleteLine(line.id)}
            onToggleStar={() => handleToggleStar(line)}
            onNewTransaction={() => handleNewTransaction(line)}
          />
        ))}
      </div>

      {filteredLines.length === 0 && (
        <div className="text-center py-12">
          {showStarredOnly ? (
            <>
              <Star className="h-16 w-16 text-yellow-300 mx-auto mb-4 animate-pulse" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد خطوط مميزة</h3>
              <p className="text-gray-500 mb-4">قم بتمييز بعض الخطوط لعرضها هنا</p>
            </>
          ) : searchTerm ? (
            <>
              <Search className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد نتائج</h3>
              <p className="text-gray-500 mb-4">لم يتم العثور على خطوط تطابق البحث "{searchTerm}"</p>
            </>
          ) : (
            <>
              <Grid3X3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد خطوط</h3>
              <p className="text-gray-500 mb-4">ابدأ بإضافة خطوط للمحافظ المتاحة</p>
            </>
          )}
          {!showStarredOnly && !searchTerm && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              إضافة خط جديد
            </button>
          )}
        </div>
      )}

      {showForm && (
        <LineForm
          line={editingLine}
          wallets={wallets}
          onSave={handleSaveLine}
          onClose={() => {
            setShowForm(false);
            setEditingLine(null);
          }}
        />
      )}

      {showTransactionForm && selectedLineForTransaction && (
        <TransactionForm
          line={selectedLineForTransaction}
          commissionRules={commissionRules}
          onSave={handleSaveTransaction}
          onClose={() => {
            setShowTransactionForm(false);
            setSelectedLineForTransaction(null);
          }}
        />
      )}
    </div>
  );
}
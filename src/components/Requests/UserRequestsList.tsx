import { useState, useEffect, useCallback } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { 
  Plus, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ArrowUpDown,
  Calendar,
  MessageSquare,
  Filter,
  User,
  X
} from 'lucide-react';
import { ref, get, push, set } from 'firebase/database';
import { database } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { TransactionRequest, Line, Wallet } from '../../types';
import { formatDate, formatCurrency, formatTimeAgo } from '../../utils/dateUtils';
import { showSuccess, showError } from '../../utils/toast';
import { CustomerAutoComplete } from '../Common';

export function UserRequestsList() {
  const { userData } = useAuth();
  const [requests, setRequests] = useState<TransactionRequest[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<TransactionRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // Handle ESC key for modal
  useEscapeKey(() => {
    if (showNewRequestForm) {
      setShowNewRequestForm(false);
    }
  }, showNewRequestForm);

  const [newRequest, setNewRequest] = useState({
    lineId: '',
    type: 'withdraw' as 'withdraw' | 'deposit',
    amount: 0,
    customerWalletNumber: '',
    customerName: ''
  });

  const [selectedCustomer, setSelectedCustomer] = useState<{
    id: string;
    name: string;
    mobile: string;
    username?: string;
  } | null>(null);

  const [showAutoFillMessage, setShowAutoFillMessage] = useState(false);

  // Handle customer selection
  const handleCustomerSelect = (customer: {
    id: string;
    name: string;
    mobile: string;
    username?: string;
  } | null) => {
    setSelectedCustomer(customer);
    if (customer) {
      setNewRequest(prev => ({
        ...prev,
        customerName: customer.name,
        customerWalletNumber: customer.mobile
      }));
    }
  };

  const loadData = useCallback(async () => {
    if (!userData) return;
    
    try {
      // Load user's requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      if (requestsSnapshot.exists()) {
        const requestsData = requestsSnapshot.val();
        const requestsList = Object.keys(requestsData)
          .map(key => ({ ...requestsData[key], id: key }))
          .filter(req => req.userId === userData.id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setRequests(requestsList);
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
  }, [userData]);

  const filterRequests = useCallback(() => {
    let filtered = requests;
    
    if (statusFilter) {
      filtered = filtered.filter(req => req.status === statusFilter);
    }
    
    setFilteredRequests(filtered);
  }, [requests, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    filterRequests();
  }, [filterRequests]);

  // Auto-fill customer data when line is selected
  useEffect(() => {
    if (newRequest.lineId) {
      const selectedLine = lines.find(line => line.id === newRequest.lineId);
      if (selectedLine) {
        setNewRequest(prev => ({
          ...prev,
          customerName: selectedLine.owner.name,
          customerWalletNumber: selectedLine.owner.mobile
        }));
      }
    }
  }, [newRequest.lineId, lines]);

  // Auto-fill user data when opening new request form for new users
  useEffect(() => {
    if (showNewRequestForm && userData) {
      // Check if user is new (no previous requests) or if form is empty
      const isNewUser = requests.length === 0;
      const isFormEmpty = !newRequest.customerName && !newRequest.customerWalletNumber;
      
      if (isNewUser || isFormEmpty) {
        // Auto-fill with user data for new users or when form is empty
        setNewRequest(prev => ({
          ...prev,
          customerName: userData.username, // Use username as customer name
          customerWalletNumber: userData.mobile
        }));
        
        // Show auto-fill message for new users
        if (isNewUser) {
          setShowAutoFillMessage(true);
          // Hide message after 3 seconds
          setTimeout(() => setShowAutoFillMessage(false), 3000);
        }
      }
    }
  }, [showNewRequestForm, userData, requests.length, newRequest.customerName, newRequest.customerWalletNumber]);

  const getLineById = (lineId: string) => {
    return lines.find(l => l.id === lineId);
  };

  const getWalletByLineId = (lineId: string) => {
    const line = getLineById(lineId);
    if (!line) return undefined;
    return wallets.find(w => w.id === line.walletId);
  };

  const resetForm = () => {
    setNewRequest({
      lineId: '',
      type: 'withdraw',
      amount: 0,
      customerWalletNumber: '',
      customerName: ''
    });
    setSelectedCustomer(null);
    setShowAutoFillMessage(false);
  };

  const handleCloseForm = () => {
    setShowNewRequestForm(false);
    resetForm();
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userData) return;

    try {
      const requestsRef = ref(database, 'transactionRequests');
      const newRef = push(requestsRef);
      
      const request = {
        ...newRequest,
        id: newRef.key,
        userId: userData.id,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      
      await set(newRef, request);
      
      setShowNewRequestForm(false);
      resetForm();
      
      showSuccess('تم إرسال الطلب بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error submitting request:', error);
      showError('حدث خطأ أثناء إرسال الطلب');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'في الانتظار';
      case 'approved':
        return 'مقبول';
      case 'rejected':
        return 'مرفوض';
      default:
        return 'غير محدد';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      case 'approved':
        return 'bg-green-50 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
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
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">طلباتي</h2>
        <button
          onClick={() => setShowNewRequestForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="h-4 w-4 ml-2" />
          طلب جديد
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center">
            <Filter className="h-5 w-5 text-gray-400 ml-2" />
            <span className="text-sm font-medium text-gray-700">فلترة:</span>
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">جميع الحالات</option>
            <option value="pending">في الانتظار</option>
            <option value="approved">مقبول</option>
            <option value="rejected">مرفوض</option>
          </select>
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {filteredRequests.map((request) => {
          const line = getLineById(request.lineId);
          const wallet = getWalletByLineId(request.lineId);
          
          return (
            <div key={request.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-all duration-300">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      request.type === 'withdraw' ? 'bg-red-100' : 'bg-green-100'
                    }`}>
                      <ArrowUpDown className={`h-6 w-6 ${
                        request.type === 'withdraw' ? 'text-red-600' : 'text-green-600'
                      }`} />
                    </div>
                    
                    <div>
                      <h3 className="font-bold text-gray-900">
                        طلب {request.type === 'withdraw' ? 'سحب' : 'إيداع'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {line?.phoneNumber} • {wallet?.name}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-left">
                    <div className="text-lg font-bold text-gray-900">
                      {formatCurrency(request.amount)}
                    </div>
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(request.status)}`}>
                      {getStatusIcon(request.status)}
                      <span className="mr-1">{getStatusText(request.status)}</span>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">العميل: </span>
                      <span className="font-medium">{request.customerName}</span>
                    </div>
                    {request.customerWalletNumber && (
                      <div>
                        <span className="text-gray-600">الرقم: </span>
                        <span className="font-medium" dir="ltr">{request.customerWalletNumber}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Request Details */}
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 ml-1" />
                    <span>{formatTimeAgo(request.createdAt)}</span>
                  </div>
                </div>

                {/* Rejection Reason */}
                {request.status === 'rejected' && request.rejectionReason && (
                  <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <MessageSquare className="h-5 w-5 text-red-600 mt-0.5 ml-2 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-red-800 mb-1">سبب الرفض:</div>
                        <div className="text-sm text-red-700 bg-white rounded p-2 border border-red-100">
                          {request.rejectionReason}
                        </div>
                        {request.processedAt && (
                          <div className="text-xs text-red-600 mt-2">
                            تم الرفض في: {formatDate(request.processedAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Processing Info */}
                {request.processedAt && request.processedBy && (
                  <div className="mt-4 text-xs text-gray-500">
                    تم المعالجة بواسطة {request.processedBy} في {formatDate(request.processedAt)}
                  </div>
                )}

                {/* Actions for rejected requests */}
                {request.status === 'rejected' && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        // Reset form with current request data
                        setNewRequest({
                          lineId: request.lineId,
                          type: request.type,
                          amount: request.amount,
                          customerWalletNumber: request.customerWalletNumber || '',
                          customerName: request.customerName
                        });
                        setShowNewRequestForm(true);
                      }}
                      className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
                    >
                      <Plus className="h-4 w-4 ml-2" />
                      إعادة فتح الطلب
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredRequests.length === 0 && (
        <div className="text-center py-12">
          <ArrowUpDown className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد طلبات</h3>
          <p className="text-gray-500 mb-4">لم تقم بإرسال أي طلبات بعد</p>
          <button
            onClick={() => setShowNewRequestForm(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            إرسال طلب جديد
          </button>
        </div>
      )}

      {/* New Request Form Modal */}
      {showNewRequestForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold">طلب جديد</h3>
              <button
                onClick={handleCloseForm}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            
            {/* Auto-fill message for new users */}
            {showAutoFillMessage && (
              <div className="mx-6 mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <User className="h-5 w-5 text-blue-400" />
                  </div>
                  <div className="mr-3">
                    <p className="text-sm text-blue-800">
                      تم ملء البيانات تلقائياً من ملفك الشخصي
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  نوع العملية *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNewRequest({...newRequest, type: 'withdraw'})}
                    className={`p-4 rounded-lg border-2 transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse ${
                      newRequest.type === 'withdraw'
                        ? 'border-red-500 bg-red-50 text-red-700 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-lg">📤</span>
                    <span className="font-medium">سحب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRequest({...newRequest, type: 'deposit'})}
                    className={`p-4 rounded-lg border-2 transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse ${
                      newRequest.type === 'deposit'
                        ? 'border-green-500 bg-green-50 text-green-700 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-lg">📥</span>
                    <span className="font-medium">إيداع</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الخط *
                </label>
                <select
                  value={newRequest.lineId}
                  onChange={(e) => setNewRequest({...newRequest, lineId: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">اختر الخط</option>
                  {lines.map((line) => {
                    const wallet = wallets.find(w => w.id === line.walletId);
                    return (
                      <option key={line.id} value={line.id}>
                        {line.phoneNumber} - {wallet?.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  المبلغ *
                </label>
                <input
                  type="number"
                  value={newRequest.amount || ''}
                  onChange={(e) => setNewRequest({...newRequest, amount: Number(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="أدخل المبلغ"
                  required
                  min="1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  البحث عن العميل
                  <span className="text-xs text-blue-600 mr-1">(اختياري)</span>
                </label>
                <CustomerAutoComplete
                  value={newRequest.customerName}
                  onChange={(value) => setNewRequest({...newRequest, customerName: value})}
                  onCustomerSelect={handleCustomerSelect}
                  placeholder="ابحث عن العميل بالاسم أو رقم الهاتف..."
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم العميل *
                    <span className="text-xs text-blue-600 mr-1">(مملوء تلقائياً)</span>
                  </label>
                  <input
                    type="text"
                    value={newRequest.customerName}
                    onChange={(e) => setNewRequest({...newRequest, customerName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-blue-50"
                    placeholder="أدخل اسم العميل"
                    required
                    dir="rtl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم محفظة العميل
                    <span className="text-xs text-blue-600 mr-1">(مملوء تلقائياً)</span>
                  </label>
                  <input
                    type="text"
                    value={newRequest.customerWalletNumber}
                    onChange={(e) => setNewRequest({...newRequest, customerWalletNumber: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-blue-50"
                    placeholder="01xxxxxxxxx"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Selected Customer Info */}
              {selectedCustomer && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 rtl:space-x-reverse">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-blue-900">
                          {selectedCustomer.name}
                        </div>
                        <div className="text-xs text-blue-700">
                          {selectedCustomer.mobile}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCustomerSelect(null)}
                      className="text-blue-400 hover:text-blue-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex space-x-3 rtl:space-x-reverse pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewRequestForm(false)}
                  className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  إرسال الطلب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
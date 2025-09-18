import { useState, useEffect, useCallback } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import Swal from 'sweetalert2';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  ArrowUpDown, 
  User,
  Calendar,
  MessageSquare,
  Filter,
  Check,
  X
} from 'lucide-react';
import { ref, get, set, push } from 'firebase/database';
import { database } from '../../lib/firebase';
import { TransactionRequest, Line, Wallet, Transaction, CommissionRule } from '../../types';
import { formatDate, formatCurrency, formatTimeAgo } from '../../utils/dateUtils';
import { showSuccess, showError, confirmAction } from '../../utils/toast';
import { calculateCommission } from '../../utils/commission';

export function RequestsManager() {
  const [requests, setRequests] = useState<TransactionRequest[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<TransactionRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [processingRequest, setProcessingRequest] = useState<string | null>(null);

  // Handle ESC key for modals (if any exist)
  useEscapeKey(() => {
    // Add modal close logic here if modals are added later
  }, false);

  // Quick rejection reasons
  const quickReasons = [
    'رصيد غير كافي',
    'تجاوز الحد اليومي',
    'تجاوز الحد الشهري',
    'بيانات غير صحيحة',
    'خط غير متاح حالياً',
    'طلب مكرر',
    'معلومات العميل غير مكتملة',
    'رقم المحفظة غير صحيح',
    'المبلغ غير مسموح',
    'طلب خارج أوقات العمل'
  ];

  const loadData = async () => {
    try {
      // Load requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      if (requestsSnapshot.exists()) {
        const requestsData = requestsSnapshot.val();
        const requestsList = Object.keys(requestsData).map(key => ({
          ...requestsData[key],
          id: key
        }));
        setRequests(requestsList.sort((a, b) => 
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

  const filterRequests = useCallback(() => {
    let filtered = requests;
    
    if (statusFilter) {
      filtered = filtered.filter(req => req.status === statusFilter);
    }
    
    setFilteredRequests(filtered);
  }, [requests, statusFilter]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterRequests();
  }, [filterRequests]);

  const getLineById = (lineId: string) => {
    return lines.find(l => l.id === lineId);
  };

  const getWalletByLineId = (lineId: string) => {
    const line = getLineById(lineId);
    if (!line) return undefined;
    return wallets.find(w => w.id === line.walletId);
  };

  const handleApproveRequest = async (request: TransactionRequest) => {
    const confirmed = await confirmAction(
      'موافقة على الطلب',
      `هل أنت متأكد من الموافقة على طلب ${request.type === 'withdraw' ? 'السحب' : 'الإيداع'} بمبلغ ${formatCurrency(request.amount)}؟`,
      'موافقة'
    );
    
    if (!confirmed) return;

    setProcessingRequest(request.id);
    
    try {
      // Load commission rules
      const rulesRef = ref(database, 'commissionRules');
      const rulesSnapshot = await get(rulesRef);
      let commissionRules: CommissionRule[] = [];
      
      if (rulesSnapshot.exists()) {
        const rulesData = rulesSnapshot.val();
        commissionRules = Object.keys(rulesData).map(key => ({
          ...rulesData[key],
          id: key
        }));
      }

      // Calculate commission
      const calculation = calculateCommission(request.amount, request.type, commissionRules);

      // Create transaction
      const transactionsRef = ref(database, 'transactions');
      const newTransactionRef = push(transactionsRef);
      
      const transaction: Omit<Transaction, 'id'> = {
        lineId: request.lineId,
        type: request.type,
        amount: request.amount,
        commission: calculation.commission,
        customerReceives: calculation.customerReceives,
        customerWalletNumber: request.customerWalletNumber,
        customerName: request.customerName,
        deliveryStatus: 'pending',
        notes: `تم إنشاؤها من طلب المستخدم ${request.userId}`,
        createdAt: new Date().toISOString(),
        createdBy: 'admin'
      };

      await set(newTransactionRef, transaction);

      // Update request status
      await set(ref(database, `transactionRequests/${request.id}`), {
        ...request,
        status: 'approved',
        processedAt: new Date().toISOString(),
        processedBy: 'admin'
      });

      showSuccess('تم قبول الطلب وإنشاء العملية بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error approving request:', error);
      showError('حدث خطأ أثناء معالجة الطلب');
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleRejectRequest = async (request: TransactionRequest, reason?: string) => {
    let rejectionReason = reason;
    
    if (!rejectionReason) {
      // Show quick reasons dialog
      const dialogHtml = `
        <div class="text-right mb-4">
          <p class="mb-2 font-medium text-gray-700">اختر سبب الرفض:</p>
          <div class="border rounded p-2 max-h-40 overflow-y-auto bg-gray-50" id="reasonsContainer">
            ${quickReasons.map((r) => 
              `<button type="button" class="reason-btn block w-full text-right p-2 hover:bg-gray-100 rounded transition-colors" data-reason="${r}">${r}</button>`
            ).join('')}
          </div>
        </div>
        <input id="customReason" class="swal2-input" placeholder="أو اكتب سبب مخصص..." style="text-align: right;" dir="rtl">
      `;

      const { value: customReason } = await Swal.fire({
        title: 'سبب الرفض',
        html: dialogHtml,
        showCancelButton: true,
        confirmButtonText: 'رفض الطلب',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        didOpen: () => {
          // Add event listeners after the modal opens
          const reasonButtons = document.querySelectorAll('.reason-btn');
          const customInput = document.getElementById('customReason') as HTMLInputElement;
          
          reasonButtons.forEach(btn => {
            btn.addEventListener('click', () => {
              const reason = btn.getAttribute('data-reason');
              if (reason && customInput) {
                customInput.value = reason;
                
                // Highlight selected reason
                reasonButtons.forEach(b => {
                  b.classList.remove('bg-blue-100', 'text-blue-800');
                  b.classList.add('hover:bg-gray-100');
                });
                btn.classList.add('bg-blue-100', 'text-blue-800');
                btn.classList.remove('hover:bg-gray-100');
              }
            });
          });
        },
        preConfirm: () => {
          const customInput = (document.getElementById('customReason') as HTMLInputElement)?.value?.trim();
          if (!customInput) {
            Swal.showValidationMessage('يرجى إدخال سبب الرفض');
            return false;
          }
          return customInput;
        }
      });

      if (!customReason) return;
      rejectionReason = customReason;
    }

    setProcessingRequest(request.id);
    
    try {
      await set(ref(database, `transactionRequests/${request.id}`), {
        ...request,
        status: 'rejected',
        rejectionReason,
        processedAt: new Date().toISOString(),
        processedBy: 'admin'
      });

      showSuccess('تم رفض الطلب');
      await loadData();
    } catch (error) {
      console.error('Error rejecting request:', error);
      showError('حدث خطأ أثناء رفض الطلب');
    } finally {
      setProcessingRequest(null);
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
        <h2 className="text-2xl font-bold text-gray-900">طلبات المستخدمين</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">المعلقة:</span>
          <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-sm font-medium">
            {requests.filter(r => r.status === 'pending').length}
          </span>
        </div>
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
          const isProcessing = processingRequest === request.id;
          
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
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 ml-1" />
                    <span>{formatTimeAgo(request.createdAt)}</span>
                  </div>
                  
                  <div className="flex items-center">
                    <User className="h-4 w-4 ml-1" />
                    <span>المستخدم: {request.userId}</span>
                  </div>
                </div>

                {/* Actions for pending requests */}
                {request.status === 'pending' && (
                  <div className="flex space-x-3 rtl:space-x-reverse">
                    <button
                      onClick={() => handleApproveRequest(request)}
                      disabled={isProcessing}
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                      ) : (
                        <Check className="h-4 w-4 ml-2" />
                      )}
                      موافقة
                    </button>
                    
                    <button
                      onClick={() => handleRejectRequest(request)}
                      disabled={isProcessing}
                      className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center disabled:opacity-50"
                    >
                      <X className="h-4 w-4 ml-2" />
                      رفض
                    </button>
                  </div>
                )}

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
              </div>
            </div>
          );
        })}
      </div>

      {filteredRequests.length === 0 && (
        <div className="text-center py-12">
          <ArrowUpDown className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد طلبات</h3>
          <p className="text-gray-500">
            {statusFilter === 'pending' 
              ? 'لا توجد طلبات معلقة حالياً' 
              : 'لم يتم العثور على طلبات تطابق الفلاتر المحددة'
            }
          </p>
        </div>
      )}
    </div>
  );
}
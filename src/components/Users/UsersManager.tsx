import { useState, useEffect, useCallback } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { 
  Users, 
  UserPlus,
  UserCheck, 
  UserX, 
  Shield, 
  ShieldOff,
  Eye,
  MoreVertical,
  Search,
  Calendar,
  Phone,
  AlertCircle,
  Clock,
  X
} from 'lucide-react';
import { ref, get, set, push } from 'firebase/database';
import { database } from '../../lib/firebase';
import { User, UserStatistics, Transaction, TransactionRequest } from '../../types';
import { formatDate, formatTimeAgo } from '../../utils/dateUtils';
import { showSuccess, showError, confirmAction } from '../../utils/toast';
import Swal from 'sweetalert2';

export function UsersManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [transactionRequests, setTransactionRequests] = useState<TransactionRequest[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showCreateUserForm, setShowCreateUserForm] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    mobile: '',
    role: 'user' as 'admin' | 'user',
    password: ''
  });

  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 5,
    total: 0
  });

  // Handle ESC key for modals
  useEscapeKey(() => {
    if (showUserDetails) {
      setShowUserDetails(false);
      setSelectedUser(null);
    }
    if (showCreateUserForm) {
      setShowCreateUserForm(false);
    }
  }, showUserDetails || showCreateUserForm);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load users
      const usersRef = ref(database, 'users');
      const usersSnapshot = await get(usersRef);
      if (usersSnapshot.exists()) {
        const usersData = usersSnapshot.val();
        const usersList = Object.keys(usersData).map(key => ({
          ...usersData[key],
          id: key
        }));
        setUsers(usersList.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }


      // Load transaction requests
      const requestsRef = ref(database, 'transactionRequests');
      const requestsSnapshot = await get(requestsRef);
      if (requestsSnapshot.exists()) {
        const requestsData = requestsSnapshot.val();
        const requestsList = Object.keys(requestsData).map(key => ({
          ...requestsData[key],
          id: key
        }));
        setTransactionRequests(requestsList);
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
    } catch (error) {
      console.error('Error loading data:', error);
      showError('حدث خطأ أثناء تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = useCallback(() => {
    let filtered = users;
    
    if (searchTerm) {
      filtered = filtered.filter(user => 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.mobile.includes(searchTerm)
      );
    }
    
    if (roleFilter) {
      filtered = filtered.filter(user => user.role === roleFilter);
    }
    
    if (statusFilter) {
      if (statusFilter === 'active') {
        filtered = filtered.filter(user => user.isActive && !user.isBlocked);
      } else if (statusFilter === 'blocked') {
        filtered = filtered.filter(user => user.isBlocked);
      } else if (statusFilter === 'inactive') {
        filtered = filtered.filter(user => !user.isActive);
      }
    }
    
    // Update pagination total
    setPagination(prev => ({
      ...prev,
      total: filtered.length,
      page: 1 // Reset to first page when filtering
    }));
    
    setFilteredUsers(filtered);
  }, [users, searchTerm, roleFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [filterUsers]);

  // Pagination functions
  const getTotalPages = () => {
    return Math.ceil(pagination.total / pagination.limit);
  };

  const getPaginatedUsers = () => {
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    return filteredUsers.slice(startIndex, endIndex);
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({
      ...prev,
      page: Math.max(1, Math.min(page, getTotalPages()))
    }));
  };

  const handlePageSizeChange = (newLimit: number) => {
    setPagination(prev => ({
      ...prev,
      limit: newLimit,
      page: 1 // Reset to first page when changing page size
    }));
  };

  // Reset pagination when filters change
  useEffect(() => {
    setPagination(prev => ({
      ...prev,
      page: 1
    }));
  }, [searchTerm, roleFilter, statusFilter]);

  const getPageNumbers = () => {
    const totalPages = getTotalPages();
    const currentPage = pagination.page;
    const pages: (number | string)[] = [];
    
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      
      if (currentPage > 3) {
        pages.push('...');
      }
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }
      
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  const handleBlockUser = async (user: User) => {
    const { value: reason } = await Swal.fire({
      title: 'حظر المستخدم',
      input: 'textarea',
      inputLabel: 'سبب الحظر',
      inputPlaceholder: 'أدخل سبب حظر المستخدم...',
      showCancelButton: true,
      confirmButtonText: 'حظر',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#ef4444',
      inputValidator: (value) => {
        if (!value || value.trim().length < 5) {
          return 'يرجى إدخال سبب الحظر (5 أحرف على الأقل)';
        }
      }
    });

    if (!reason) return;

    const confirmed = await confirmAction(
      'تأكيد الحظر',
      `هل أنت متأكد من حظر المستخدم ${user.username}؟`,
      'حظر'
    );

    if (!confirmed) return;

    try {
      await set(ref(database, `users/${user.id}`), {
        ...user,
        isBlocked: true,
        blockedAt: new Date().toISOString(),
        blockedBy: 'admin',
        blockReason: reason
      });

      showSuccess('تم حظر المستخدم بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error blocking user:', error);
      showError('حدث خطأ أثناء حظر المستخدم');
    }
  };

  const handleUnblockUser = async (user: User) => {
    const confirmed = await confirmAction(
      'إلغاء الحظر',
      `هل أنت متأكد من إلغاء حظر المستخدم ${user.username}؟`,
      'إلغاء الحظر'
    );

    if (!confirmed) return;

    try {
      await set(ref(database, `users/${user.id}`), {
        ...user,
        isBlocked: false,
        blockedAt: null,
        blockedBy: null,
        blockReason: null
      });

      showSuccess('تم إلغاء حظر المستخدم بنجاح');
      await loadData();
    } catch (error) {
      console.error('Error unblocking user:', error);
      showError('حدث خطأ أثناء إلغاء حظر المستخدم');
    }
  };

  const handleToggleActive = async (user: User) => {
    const action = user.isActive ? 'إلغاء تفعيل' : 'تفعيل';
    const confirmed = await confirmAction(
      `${action} المستخدم`,
      `هل أنت متأكد من ${action} المستخدم ${user.username}؟`,
      action
    );

    if (!confirmed) return;

    try {
      await set(ref(database, `users/${user.id}`), {
        ...user,
        isActive: !user.isActive
      });

      showSuccess(`تم ${action} المستخدم بنجاح`);
      await loadData();
    } catch (error) {
      console.error(`Error ${action} user:`, error);
      showError(`حدث خطأ أثناء ${action} المستخدم`);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newUser.username || !newUser.mobile || !newUser.password) {
      showError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    // Check if username already exists
    const existingUser = users.find(u => u.username === newUser.username);
    if (existingUser) {
      showError('اسم المستخدم موجود بالفعل');
      return;
    }

    try {
      const usersRef = ref(database, 'users');
      const newUserRef = push(usersRef);
      
      const userData: User = {
        id: newUserRef.key!,
        username: newUser.username,
        mobile: newUser.mobile,
        role: newUser.role,
        isActive: true,
        isBlocked: false,
        createdAt: new Date().toISOString(),
        createdBy: 'admin'
      };

      await set(newUserRef, userData);
      
      // Also create Firebase Auth user
      try {
        const { createUserWithEmailAndPassword } = await import('firebase/auth');
        const { auth } = await import('../../lib/firebase');
        const email = `${newUser.username}@system.local`;
        await createUserWithEmailAndPassword(auth, email, newUser.password);
      } catch (authError) {
        console.warn('Firebase Auth user creation failed:', authError);
        // Continue anyway, the user is created in database
      }

      showSuccess('تم إنشاء المستخدم بنجاح');
      setShowCreateUserForm(false);
      setNewUser({
        username: '',
        mobile: '',
        role: 'user',
        password: ''
      });
      await loadData();
    } catch (error) {
      console.error('Error creating user:', error);
      showError('حدث خطأ أثناء إنشاء المستخدم');
    }
  };

  const getUserTransactions = (userId: string): (Transaction & { status: string })[] => {
    // Get user's transaction requests
    const userRequests = transactionRequests.filter(req => req.userId === userId);
    
    // Get user's actual transactions
    const userTransactions = transactions.filter(t => 
      t.createdBy === userId || 
      t.customerWalletNumber === users.find(u => u.id === userId)?.mobile
    );
    
    // Convert requests to transaction-like objects for display
    const requestTransactions = userRequests.map(req => ({
      id: req.id,
      lineId: req.lineId,
      type: req.type,
      amount: req.amount,
      commission: 0, // Not available in requests
      customerReceives: req.amount, // Simplified
      customerWalletNumber: req.customerWalletNumber,
      customerName: req.customerName,
      deliveryStatus: 'pending' as const,
      notes: `طلب ${req.status === 'approved' ? 'مقبول' : req.status === 'rejected' ? 'مرفوض' : 'معلق'}`,
      createdAt: req.createdAt,
      createdBy: req.userId,
      status: req.status // Add status for filtering
    }));
    
    // Convert actual transactions to display format
    const actualTransactions = userTransactions.map(t => ({
      ...t,
      status: 'completed' // Mark as completed
    }));
    
    // Combine and sort by date
    return [...requestTransactions, ...actualTransactions].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  };

  const getUserStats = (userId: string) => {
    // Get user's transaction requests (all statuses)
    const userRequests = transactionRequests.filter(req => req.userId === userId);
    
    // Get user's actual transactions (created by user or for user)
    const userTransactions = transactions.filter(t => 
      t.createdBy === userId || 
      t.customerWalletNumber === users.find(u => u.id === userId)?.mobile
    );
    
    // Get approved requests for amount statistics
    const approvedRequests = userRequests.filter(req => req.status === 'approved');
    
    // Calculate total transactions (requests + actual transactions)
    const totalTransactions = userRequests.length + userTransactions.length;
    
    // Calculate amounts from both approved requests and actual transactions
    const requestAmount = approvedRequests.reduce((sum, req) => sum + req.amount, 0);
    const transactionAmount = userTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalAmount = requestAmount + transactionAmount;
    
    // Calculate deposits
    const requestDeposits = approvedRequests
      .filter(req => req.type === 'deposit')
      .reduce((sum, req) => sum + req.amount, 0);
    const transactionDeposits = userTransactions
      .filter(t => t.type === 'deposit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalDeposits = requestDeposits + transactionDeposits;
    
    // Calculate withdrawals
    const requestWithdrawals = approvedRequests
      .filter(req => req.type === 'withdraw')
      .reduce((sum, req) => sum + req.amount, 0);
    const transactionWithdrawals = userTransactions
      .filter(t => t.type === 'withdraw')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalWithdrawals = requestWithdrawals + transactionWithdrawals;
    
    
    return {
      userId,
      totalTransactions,
      totalAmount,
      totalDeposits,
      totalWithdrawals,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  };

  const getStatusIcon = (user: User) => {
    if (user.isBlocked) {
      return <UserX className="h-5 w-5 text-red-500" />;
    }
    if (!user.isActive) {
      return <UserX className="h-5 w-5 text-gray-500" />;
    }
    return <UserCheck className="h-5 w-5 text-green-500" />;
  };

  const getStatusText = (user: User) => {
    if (user.isBlocked) return 'محظور';
    if (!user.isActive) return 'غير مفعل';
    return 'نشط';
  };

  const getStatusColor = (user: User) => {
    if (user.isBlocked) return 'bg-red-50 text-red-800 border-red-200';
    if (!user.isActive) return 'bg-gray-50 text-gray-800 border-gray-200';
    return 'bg-green-50 text-green-800 border-green-200';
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
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <Users className="h-8 w-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">إدارة المستخدمين</h2>
            <p className="text-sm text-gray-500">إدارة المستخدمين والتحكم في الوصول</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowCreateUserForm(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
          >
            <UserPlus className="h-4 w-4 ml-2" />
            مستخدم جديد
          </button>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">المجموع:</span>
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium">
              {pagination.total}
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="البحث بالاسم أو رقم الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">جميع الأدوار</option>
            <option value="admin">مدير</option>
            <option value="user">مستخدم</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="blocked">محظور</option>
            <option value="inactive">غير مفعل</option>
          </select>

          {/* Clear Filters */}
          <button
            onClick={() => {
              setSearchTerm('');
              setRoleFilter('');
              setStatusFilter('');
            }}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            مسح الفلاتر
          </button>
        </div>
      </div>

      {/* Users List */}
      <div className="space-y-4">
        {getPaginatedUsers().map((user) => {
          const stats = getUserStats(user.id);
          
          return (
            <div key={user.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-all duration-300">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      user.role === 'admin' ? 'bg-purple-100' : 'bg-blue-100'
                    }`}>
                      {user.role === 'admin' ? (
                        <Shield className="h-6 w-6 text-purple-600" />
                      ) : (
                        <Users className="h-6 w-6 text-blue-600" />
                      )}
                    </div>
                    
                    <div>
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <h3 className="font-bold text-gray-900">{user.username}</h3>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(user)}`}>
                          {getStatusIcon(user)}
                          <span className="mr-1">{getStatusText(user)}</span>
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 flex items-center">
                        <Phone className="h-4 w-4 ml-1" />
                        {user.mobile}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <button
                      onClick={() => {
                        setSelectedUser(user);
                        setShowUserDetails(true);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="عرض التفاصيل"
                    >
                      <Eye className="h-5 w-5" />
                    </button>
                    
                    <div className="relative">
                      <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
                        <MoreVertical className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* User Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm text-gray-600 mb-1">الدور</div>
                    <div className="font-medium flex items-center">
                      {user.role === 'admin' ? (
                        <Shield className="h-4 w-4 ml-1 text-purple-600" />
                      ) : (
                        <Users className="h-4 w-4 ml-1 text-blue-600" />
                      )}
                      {user.role === 'admin' ? 'مدير' : 'مستخدم'}
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm text-gray-600 mb-1">إجمالي العمليات</div>
                    <div className="font-medium text-lg">{stats.totalTransactions}</div>
                    <div className="text-xs text-gray-500 mt-1">الطلبات + العمليات</div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm text-gray-600 mb-1">إجمالي المبلغ</div>
                    <div className="font-medium text-lg">{stats.totalAmount.toLocaleString('ar-EG')} جنيه مصري</div>
                    <div className="text-xs text-gray-500 mt-1">الطلبات المقبولة + العمليات</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-sm text-gray-600 mb-1">إجمالي الإيداعات</div>
                    <div className="font-medium text-lg text-green-600">{stats.totalDeposits.toLocaleString('ar-EG')} جنيه مصري</div>
                  </div>
                  
                  <div className="bg-red-50 rounded-lg p-3">
                    <div className="text-sm text-gray-600 mb-1">إجمالي السحوبات</div>
                    <div className="font-medium text-lg text-red-600">{stats.totalWithdrawals.toLocaleString('ar-EG')} جنيه مصري</div>
                  </div>
                </div>

                {/* User Details */}
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 ml-1" />
                    <span>تاريخ الإنشاء: {formatDate(user.createdAt)}</span>
                  </div>
                  
                  {user.lastLoginAt && (
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 ml-1" />
                      <span>آخر دخول: {formatTimeAgo(user.lastLoginAt)}</span>
                    </div>
                  )}
                </div>

                {/* Block Reason */}
                {user.isBlocked && user.blockReason && (
                  <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 ml-2 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-red-800 mb-1">سبب الحظر:</div>
                        <div className="text-sm text-red-700 bg-white rounded p-2 border border-red-100">
                          {user.blockReason}
                        </div>
                        {user.blockedAt && (
                          <div className="text-xs text-red-600 mt-2">
                            تم الحظر في: {formatDate(user.blockedAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex space-x-3 rtl:space-x-reverse">
                  {user.isBlocked ? (
                    <button
                      onClick={() => handleUnblockUser(user)}
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
                    >
                      <UserCheck className="h-4 w-4 ml-2" />
                      إلغاء الحظر
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBlockUser(user)}
                      className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center"
                    >
                      <UserX className="h-4 w-4 ml-2" />
                      حظر المستخدم
                    </button>
                  )}
                  
                  <button
                    onClick={() => handleToggleActive(user)}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors flex items-center justify-center ${
                      user.isActive
                        ? 'bg-gray-600 text-white hover:bg-gray-700'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {user.isActive ? (
                      <>
                        <ShieldOff className="h-4 w-4 ml-2" />
                        إلغاء التفعيل
                      </>
                    ) : (
                      <>
                        <Shield className="h-4 w-4 ml-2" />
                        تفعيل
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد مستخدمين</h3>
          <p className="text-gray-500">
            {searchTerm || roleFilter || statusFilter
              ? 'لم يتم العثور على مستخدمين تطابق الفلاتر المحددة'
              : 'لا توجد مستخدمين مسجلين حالياً'
            }
          </p>
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.total > 0 && pagination.total > pagination.limit && (
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            {/* Page Info */}
            <div className="text-sm text-gray-600">
              عرض {((pagination.page - 1) * pagination.limit) + 1}-{Math.min(pagination.page * pagination.limit, pagination.total)} من أصل {pagination.total} مستخدم
            </div>
            
            {/* Pagination Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Page Size Selector */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">عدد المستخدمين في الصفحة:</label>
                <select
                  value={pagination.limit}
                  onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
                  className="px-3 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              
              {/* Quick Jump */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">انتقل إلى:</label>
                <input
                  type="number"
                  min="1"
                  max={getTotalPages()}
                  value={pagination.page}
                  onChange={(e) => {
                    const page = parseInt(e.target.value);
                    if (page >= 1 && page <= getTotalPages()) {
                      handlePageChange(page);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const page = parseInt(e.currentTarget.value);
                      if (page >= 1 && page <= getTotalPages()) {
                        handlePageChange(page);
                      }
                    }
                  }}
                  className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <span className="text-sm text-gray-600">من {getTotalPages()}</span>
              </div>
              
              {/* Navigation Buttons */}
              <div className="flex items-center space-x-1 rtl:space-x-reverse">
                {/* First Page */}
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={pagination.page === 1}
                  className="px-2 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="الصفحة الأولى"
                >
                  ««
                </button>
                
                {/* Previous Page */}
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="الصفحة السابقة"
                >
                  ‹
                </button>
                
                {/* Page Numbers */}
                {getPageNumbers().map((page, index) => (
                  <button
                    key={index}
                    onClick={() => typeof page === 'number' ? handlePageChange(page) : null}
                    disabled={page === '...'}
                    className={`px-3 py-1 text-sm border rounded ${
                      page === pagination.page
                        ? 'bg-blue-600 text-white border-blue-600'
                        : page === '...'
                        ? 'border-transparent cursor-default'
                        : 'border-gray-300 hover:bg-gray-50'
                    } disabled:cursor-default`}
                  >
                    {page}
                  </button>
                ))}
                
                {/* Next Page */}
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= getTotalPages()}
                  className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="الصفحة التالية"
                >
                  ›
                </button>
                
                {/* Last Page */}
                <button
                  onClick={() => handlePageChange(getTotalPages())}
                  disabled={pagination.page >= getTotalPages()}
                  className="px-2 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  title="الصفحة الأخيرة"
                >
                  »»
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {showUserDetails && selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          transactions={getUserTransactions(selectedUser.id)}
          stats={getUserStats(selectedUser.id)}
          onClose={() => {
            setShowUserDetails(false);
            setSelectedUser(null);
          }}
        />
      )}

      {/* Create User Modal */}
      {showCreateUserForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">إنشاء مستخدم جديد</h3>
                <button
                  onClick={() => setShowCreateUserForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم المستخدم *
                  </label>
                  <input
                    type="text"
                    value={newUser.username}
                    onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="أدخل اسم المستخدم"
                    required
                    dir="rtl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم الهاتف *
                  </label>
                  <input
                    type="tel"
                    value={newUser.mobile}
                    onChange={(e) => setNewUser({...newUser, mobile: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="01xxxxxxxxx"
                    required
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور *
                  </label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="أدخل كلمة المرور"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الدور
                  </label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value as 'admin' | 'user'})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="user">مستخدم</option>
                    <option value="admin">مدير</option>
                  </select>
                </div>

                <div className="flex space-x-3 rtl:space-x-reverse pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateUserForm(false)}
                    className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    إنشاء المستخدم
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// User Details Modal Component
interface UserDetailsModalProps {
  user: User;
  transactions: (Transaction & { status: string })[];
  stats: UserStatistics;
  onClose: () => void;
}

function UserDetailsModal({ user, transactions, stats, onClose }: UserDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900">تفاصيل المستخدم</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* User Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">اسم المستخدم</label>
                <p className="text-lg font-semibold">{user.username}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">رقم الهاتف</label>
                <p className="text-lg font-semibold">{user.mobile}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">الدور</label>
                <p className="text-lg font-semibold">
                  {user.role === 'admin' ? 'مدير' : 'مستخدم'}
                </p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">تاريخ الإنشاء</label>
                <p className="text-lg font-semibold">{formatDate(user.createdAt)}</p>
              </div>
              {user.lastLoginAt && (
                <div>
                  <label className="text-sm font-medium text-gray-600">آخر دخول</label>
                  <p className="text-lg font-semibold">{formatTimeAgo(user.lastLoginAt)}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-gray-600">الحالة</label>
                <p className="text-lg font-semibold">
                  {user.isBlocked ? 'محظور' : user.isActive ? 'نشط' : 'غير مفعل'}
                </p>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.totalTransactions}</div>
              <div className="text-sm text-blue-800">إجمالي العمليات</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.totalAmount.toLocaleString('ar-EG')}</div>
              <div className="text-sm text-green-800">إجمالي المبلغ (جنيه مصري)</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.totalDeposits.toLocaleString('ar-EG')}</div>
              <div className="text-sm text-purple-800">إجمالي الإيداعات (جنيه مصري)</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">{stats.totalWithdrawals.toLocaleString('ar-EG')}</div>
              <div className="text-sm text-orange-800">إجمالي السحوبات (جنيه مصري)</div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-4">الطلبات الأخيرة</h4>
            {transactions.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {transactions.slice(0, 10).map((transaction) => (
                  <div key={transaction.id} className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
                    <div>
                      <div className="font-medium">
                        {transaction.type === 'withdraw' ? 'سحب' : 'إيداع'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatDate(transaction.createdAt)}
                      </div>
                      <div className="text-xs text-gray-400">
                        {transaction.notes}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">
                        {transaction.amount.toLocaleString('ar-EG')} جنيه مصري
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs ${
                        transaction.status === 'approved' ? 'bg-green-100 text-green-800' :
                        transaction.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {transaction.status === 'approved' ? 'مقبول' :
                         transaction.status === 'rejected' ? 'مرفوض' : 'معلق'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                لا توجد طلبات لهذا المستخدم
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

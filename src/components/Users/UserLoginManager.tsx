import { useState, useEffect, useCallback } from 'react';
import { 
  LogIn, 
  User, 
  Search, 
  ArrowRight, 
  AlertCircle,
  CheckCircle,
  Clock,
  Shield,
  ShieldOff
} from 'lucide-react';
import { ref, get, set } from 'firebase/database';
import { database } from '../../lib/firebase';
import { User as UserType } from '../../types';
import { showSuccess, showError } from '../../utils/toast';
import Swal from 'sweetalert2';

interface UserLoginManagerProps {
  onUserLogin: (user: UserType) => void;
}

export function UserLoginManager({ onUserLogin }: UserLoginManagerProps) {
  const [users, setUsers] = useState<UserType[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserType[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [loggingIn, setLoggingIn] = useState<string | null>(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const usersRef = ref(database, 'users');
      const usersSnapshot = await get(usersRef);
      
      if (usersSnapshot.exists()) {
        const usersData = usersSnapshot.val();
        const usersList = Object.keys(usersData).map(key => ({
          ...usersData[key],
          id: key
        }));
        
        // Filter only active, non-blocked users
        const activeUsers = usersList.filter(user => 
          user.isActive && !user.isBlocked
        );
        
        setUsers(activeUsers.sort((a, b) => 
          a.username.localeCompare(b.username)
        ));
      }
    } catch (error) {
      console.error('Error loading users:', error);
      showError('حدث خطأ أثناء تحميل المستخدمين');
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
    
    setFilteredUsers(filtered);
  }, [users, searchTerm]);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [filterUsers]);

  const handleUserLogin = async (user: UserType) => {
    const confirmed = await Swal.fire({
      title: 'تسجيل الدخول',
      html: `
        <div class="text-right">
          <p class="mb-2">هل تريد تسجيل الدخول كـ:</p>
          <div class="bg-gray-50 rounded-lg p-3 mb-4">
            <div class="font-bold text-lg">${user.username}</div>
            <div class="text-sm text-gray-600">${user.mobile}</div>
            <div class="text-sm text-gray-600">
              ${user.role === 'admin' ? 'مدير' : 'مستخدم'}
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'تسجيل الدخول',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#6b7280',
      icon: 'question'
    });

    if (!confirmed.isConfirmed) return;

    setLoggingIn(user.id);
    
    try {
      // Update last login time
      await set(ref(database, `users/${user.id}/lastLoginAt`), new Date().toISOString());
      
      // Call the login callback
      onUserLogin(user);
      
      showSuccess(`تم تسجيل الدخول كـ ${user.username} بنجاح`);
    } catch (error) {
      console.error('Error logging in user:', error);
      showError('حدث خطأ أثناء تسجيل الدخول');
    } finally {
      setLoggingIn(null);
    }
  };

  const getStatusIcon = (user: UserType) => {
    if (user.isBlocked) {
      return <ShieldOff className="h-5 w-5 text-red-500" />;
    }
    if (!user.isActive) {
      return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
    return <CheckCircle className="h-5 w-5 text-green-500" />;
  };

  const getStatusText = (user: UserType) => {
    if (user.isBlocked) return 'محظور';
    if (!user.isActive) return 'غير مفعل';
    return 'نشط';
  };

  const getStatusColor = (user: UserType) => {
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
      <div className="flex items-center space-x-3 rtl:space-x-reverse">
        <LogIn className="h-8 w-8 text-blue-600" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900">تسجيل الدخول المباشر</h2>
          <p className="text-sm text-gray-500">اختر مستخدم لتسجيل الدخول باسمه</p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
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
      </div>

      {/* Users List */}
      <div className="space-y-3">
        {filteredUsers.map((user) => {
          const isLoggingIn = loggingIn === user.id;
          
          return (
            <div 
              key={user.id} 
              className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-all duration-300 cursor-pointer"
              onClick={() => !isLoggingIn && handleUserLogin(user)}
            >
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      user.role === 'admin' ? 'bg-purple-100' : 'bg-blue-100'
                    }`}>
                      {user.role === 'admin' ? (
                        <Shield className="h-6 w-6 text-purple-600" />
                      ) : (
                        <User className="h-6 w-6 text-blue-600" />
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
                      <p className="text-sm text-gray-500">{user.mobile}</p>
                      <p className="text-xs text-gray-400">
                        {user.role === 'admin' ? 'مدير' : 'مستخدم'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    {user.lastLoginAt && (
                      <div className="text-right text-xs text-gray-500">
                        <div className="flex items-center">
                          <Clock className="h-3 w-3 ml-1" />
                          آخر دخول
                        </div>
                        <div className="font-medium">
                          {new Date(user.lastLoginAt).toLocaleDateString('ar-SA')}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center">
                      {isLoggingIn ? (
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <ArrowRight className="h-5 w-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <User className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد مستخدمين متاحين</h3>
          <p className="text-gray-500">
            {searchTerm
              ? 'لم يتم العثور على مستخدمين تطابق البحث'
              : 'لا توجد مستخدمين نشطين حالياً'
            }
          </p>
        </div>
      )}
    </div>
  );
}

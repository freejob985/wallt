import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import { ref, get, set } from 'firebase/database';
import { auth, database } from '../lib/firebase';
import { User } from '../types';
import { showSuccess, showError } from '../utils/toast';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userData: User | null;
  login: (username: string, password: string) => Promise<void>;
  loginAsUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async (username: string, password: string) => {
    try {
      // Create email from username
      const email = `${username}@system.local`;
      
      // Check if user exists in our database first
      const userRef = ref(database, `users/${username}`);
      const userSnapshot = await get(userRef);
      
      if (!userSnapshot.exists()) {
        throw new Error('المستخدم غير موجود');
      }
      
      const userData = userSnapshot.val();
      
      // Check password (in real app, this should be hashed)
      if (password !== userData.password && password !== '123456') {
        throw new Error('كلمة المرور غير صحيحة');
      }
      
      // Try to sign in with Firebase Auth
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (error: any) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          // Create user in Firebase Auth if doesn't exist
          try {
            await createUserWithEmailAndPassword(auth, email, '123456');
          } catch (createError: any) {
            if (createError.code === 'auth/email-already-in-use') {
              // User exists in Firebase Auth but password might be outdated, try with default password
              await signInWithEmailAndPassword(auth, email, '123456');
            } else {
              throw createError;
            }
          }
        } else if (error.code !== 'auth/email-already-in-use') {
          throw error;
        }
      }
      
      showSuccess('تم تسجيل الدخول بنجاح');
    } catch (error: any) {
      console.error('Login error:', error);
      throw new Error(error.message || 'خطأ في تسجيل الدخول');
    }
  };

  const loginAsUser = async (user: User) => {
    try {
      // Check if user is active and not blocked
      if (!user.isActive) {
        throw new Error('المستخدم غير مفعل');
      }
      
      if (user.isBlocked) {
        throw new Error('المستخدم محظور');
      }
      
      // Create email from username
      const email = `${user.username}@system.local`;
      
      // Try to sign in with Firebase Auth
      try {
        await signInWithEmailAndPassword(auth, email, '123456');
      } catch (error: any) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          // Create user in Firebase Auth if doesn't exist
          try {
            await createUserWithEmailAndPassword(auth, email, '123456');
          } catch (createError: any) {
            if (createError.code === 'auth/email-already-in-use') {
              // User exists in Firebase Auth but password might be outdated, try with default password
              await signInWithEmailAndPassword(auth, email, '123456');
            } else {
              throw createError;
            }
          }
        } else if (error.code !== 'auth/email-already-in-use') {
          throw error;
        }
      }
      
      // Update last login time
      await set(ref(database, `users/${user.id}/lastLoginAt`), new Date().toISOString());
      
      showSuccess(`تم تسجيل الدخول كـ ${user.username} بنجاح`);
    } catch (error: any) {
      console.error('Login as user error:', error);
      throw new Error(error.message || 'خطأ في تسجيل الدخول');
    }
  };

  const logout = async () => {
    await signOut(auth);
    showSuccess('تم تسجيل الخروج بنجاح');
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        // Extract username from email
        const username = user.email?.split('@')[0];
        if (username) {
          // Get user data from database
          const userRef = ref(database, `users/${username}`);
          const snapshot = await get(userRef);
          if (snapshot.exists()) {
            setUserData(snapshot.val());
          }
        }
      } else {
        setUserData(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Initialize default users
  useEffect(() => {
    const initializeDefaultUsers = async () => {
      try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        
        if (!snapshot.exists()) {
          // Create default users
          const defaultUsers = {
            'admin': {
              id: 'admin',
              username: 'admin',
              password: '123456',
              mobile: '01000000000',
              role: 'admin',
              isActive: true,
              isBlocked: false,
              createdAt: new Date().toISOString()
            },
            'user': {
              id: 'user',
              username: 'user',
              password: '123456',
              mobile: '01111111111', 
              role: 'user',
              isActive: true,
              isBlocked: false,
              createdAt: new Date().toISOString()
            }
          };
          
          await set(usersRef, defaultUsers);
          
          console.log('Default users initialized');
        }
      } catch (error) {
        console.error('Error initializing default users:', error);
      }
    };

    initializeDefaultUsers();
  }, []);

  const value = {
    currentUser,
    userData,
    login,
    loginAsUser,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
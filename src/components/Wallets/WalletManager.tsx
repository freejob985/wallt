import { useState, useEffect } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { Plus, Smartphone } from 'lucide-react';
import { ref, get, set, push, remove } from 'firebase/database';
import { database } from '../../lib/firebase';
import { Wallet, Line } from '../../types';
import { WalletForm } from './WalletForm';
import { WalletCard } from './WalletCard';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';

const defaultWallets: Omit<Wallet, 'id' | 'createdAt'>[] = [
  { name: 'فودافون كاش', icon: '📱', color: '#E60012', isDefault: true },
  { name: 'اتصالات كاش', icon: '💳', color: '#00B04F', isDefault: true },
  { name: 'إنستاباي', icon: '💰', color: '#FF6B35', isDefault: true },
  { name: 'أكسس باي', icon: '🏦', color: '#1B365D', isDefault: true },
];

export function WalletManager() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);

  // Handle ESC key for modal
  useEscapeKey(() => {
    if (showForm) {
      setShowForm(false);
      setEditingWallet(null);
    }
  }, showForm);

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
      } else {
        // Initialize default wallets
        await initializeDefaultWallets();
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
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializeDefaultWallets = async () => {
    try {
      const walletsRef = ref(database, 'wallets');
      const walletsToAdd: Record<string, Omit<Wallet, 'id'>> = {};
      
      defaultWallets.forEach((wallet) => {
        const newRef = push(walletsRef);
        walletsToAdd[newRef.key!] = {
          ...wallet,
          createdAt: new Date().toISOString()
        };
      });
      
      await set(walletsRef, walletsToAdd);
      await loadData();
    } catch (error) {
      console.error('Error initializing default wallets:', error);
    }
  };

  const handleSaveWallet = async (walletData: Omit<Wallet, 'id' | 'createdAt'>) => {
    try {
      const walletsRef = ref(database, 'wallets');
      
      if (editingWallet) {
        // Update existing wallet
        await set(ref(database, `wallets/${editingWallet.id}`), {
          ...walletData,
          createdAt: editingWallet.createdAt
        });
      } else {
        // Add new wallet
        const newRef = push(walletsRef);
        await set(newRef, {
          ...walletData,
          createdAt: new Date().toISOString()
        });
      }
      
      await loadData();
      setShowForm(false);
      setEditingWallet(null);
      showSuccess(editingWallet ? 'تم تحديث المحفظة بنجاح' : 'تم إضافة المحفظة بنجاح');
    } catch (error) {
      console.error('Error saving wallet:', error);
      showError('حدث خطأ أثناء حفظ المحفظة');
    }
  };

  const handleDeleteWallet = async (walletId: string) => {
    const confirmed = await confirmDelete('حذف المحفظة', 'هل أنت متأكد من حذف هذه المحفظة؟ سيتم حذف جميع الخطوط المرتبطة بها.');
    if (!confirmed) return;
    
    try {
      await remove(ref(database, `wallets/${walletId}`));
      await loadData();
      showSuccess('تم حذف المحفظة بنجاح');
    } catch (error) {
      console.error('Error deleting wallet:', error);
      showError('حدث خطأ أثناء حذف المحفظة');
    }
  };

  const getLinesCountForWallet = (walletId: string) => {
    return lines.filter(line => line.walletId === walletId).length;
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
        <h2 className="text-2xl font-bold text-gray-900">إدارة المحافظ</h2>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="h-4 w-4 ml-2" />
          إضافة محفظة
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {wallets.map((wallet) => (
          <WalletCard
            key={wallet.id}
            wallet={wallet}
            linesCount={getLinesCountForWallet(wallet.id)}
            onEdit={() => {
              setEditingWallet(wallet);
              setShowForm(true);
            }}
            onDelete={() => handleDeleteWallet(wallet.id)}
          />
        ))}
      </div>

      {wallets.length === 0 && (
        <div className="text-center py-12">
          <Smartphone className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد محافظ</h3>
          <p className="text-gray-500 mb-4">ابدأ بإضافة المحافظ لإدارة الخطوط والعمليات</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            إضافة محفظة جديدة
          </button>
        </div>
      )}

      {showForm && (
        <WalletForm
          wallet={editingWallet}
          onSave={handleSaveWallet}
          onClose={() => {
            setShowForm(false);
            setEditingWallet(null);
          }}
        />
      )}
    </div>
  );
}
import { useEffect, useState } from 'react';
import { ref, get, onValue } from 'firebase/database';
import { database } from '../lib/firebase';
import { Line, Wallet, Transaction } from '../types';
import { 
  calculateDashboardStatistics, 
  calculateWalletStatistics,
  calculateLineBalance,
  DashboardStatistics,
  WalletStatistics,
  BalanceInfo
} from '../utils/statisticsUtils';

interface UseStatisticsReturn {
  dashboardStats: DashboardStatistics | null;
  walletStats: WalletStatistics[];
  lineBalances: Record<string, BalanceInfo>;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

/**
 * Hook to fetch and calculate statistics
 * Automatically updates when data changes
 */
export function useStatistics(): UseStatisticsReturn {
  const [dashboardStats, setDashboardStats] = useState<DashboardStatistics | null>(null);
  const [walletStats, setWalletStats] = useState<WalletStatistics[]>([]);
  const [lineBalances, setLineBalances] = useState<Record<string, BalanceInfo>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all required data
      const [walletsSnap, linesSnap, transactionsSnap] = await Promise.all([
        get(ref(database, 'wallets')),
        get(ref(database, 'lines')),
        get(ref(database, 'transactions'))
      ]);

      const wallets: Wallet[] = walletsSnap.exists()
        ? Object.keys(walletsSnap.val()).map(key => ({
            ...walletsSnap.val()[key],
            id: key
          }))
        : [];

      const lines: Line[] = linesSnap.exists()
        ? Object.keys(linesSnap.val()).map(key => ({
            ...linesSnap.val()[key],
            id: key
          }))
        : [];

      const transactions: Transaction[] = transactionsSnap.exists()
        ? Object.keys(transactionsSnap.val()).map(key => ({
            ...transactionsSnap.val()[key],
            id: key
          }))
        : [];

      // Calculate all statistics
      const dashStats = calculateDashboardStatistics(lines, wallets, transactions);
      setDashboardStats(dashStats);

      const walletsStatsList = wallets.map(wallet =>
        calculateWalletStatistics(wallet, lines, transactions)
      );
      setWalletStats(walletsStatsList);

      const lineBalancesMap: Record<string, BalanceInfo> = {};
      lines.forEach(line => {
        lineBalancesMap[line.id] = calculateLineBalance(line, transactions);
      });
      setLineBalances(lineBalancesMap);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
      console.error('Error loading statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadStatistics();
  }, []);

  // Set up real-time listeners for updates
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    try {
      // Listen to transactions changes
      unsubscribers.push(
        onValue(ref(database, 'transactions'), () => {
          loadStatistics();
        })
      );

      // Listen to lines changes
      unsubscribers.push(
        onValue(ref(database, 'lines'), () => {
          loadStatistics();
        })
      );

      // Listen to wallets changes
      unsubscribers.push(
        onValue(ref(database, 'wallets'), () => {
          loadStatistics();
        })
      );
    } catch (err) {
      console.error('Error setting up listeners:', err);
    }

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, []);

  return {
    dashboardStats,
    walletStats,
    lineBalances,
    loading,
    error,
    refresh: loadStatistics
  };
}

/**
 * Hook to get statistics for a specific wallet
 */
export function useWalletStatistics(walletId: string): WalletStatistics | null {
  const { walletStats } = useStatistics();
  return walletStats.find(stat => stat.walletId === walletId) || null;
}

/**
 * Hook to get balance for a specific line
 */
export function useLineBalance(lineId: string): BalanceInfo | null {
  const { lineBalances } = useStatistics();
  return lineBalances[lineId] || null;
}

import { Transaction, Line, Wallet } from '../types';

export interface BalanceInfo {
  openingBalance: number;
  currentBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommissions: number;
}

export interface WalletStatistics extends BalanceInfo {
  walletId: string;
  walletName: string;
  lineCount: number;
  totalTransactions: number;
}

export interface DashboardStatistics {
  totalOpeningBalance: number;
  totalCurrentBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommissions: number;
  totalTransactions: number;
  walletCount: number;
  lineCount: number;
  todayStats: {
    deposits: number;
    withdrawals: number;
    commissions: number;
    transactionCount: number;
  };
  monthlyStats: {
    deposits: number;
    withdrawals: number;
    commissions: number;
    transactionCount: number;
  };
  yearlyStats: {
    deposits: number;
    withdrawals: number;
    commissions: number;
    transactionCount: number;
  };
}

/**
 * Calculate balance info for a single line
 */
export function calculateLineBalance(line: Line, transactions: Transaction[]): BalanceInfo {
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalCommissions = 0;

  transactions.forEach(tx => {
    if (tx.lineId === line.id) {
      if (tx.type === 'deposit') {
        totalDeposits += tx.amount;
      } else if (tx.type === 'withdraw') {
        totalWithdrawals += tx.amount;
      }
      totalCommissions += tx.commission;
    }
  });

  const currentBalance = line.openingBalance + totalDeposits - totalWithdrawals;

  return {
    openingBalance: line.openingBalance,
    currentBalance: Math.max(0, currentBalance),
    totalDeposits,
    totalWithdrawals,
    totalCommissions
  };
}

/**
 * Calculate statistics for a wallet
 */
export function calculateWalletStatistics(
  wallet: Wallet,
  lines: Line[],
  transactions: Transaction[]
): WalletStatistics {
  const walletLines = lines.filter(line => line.walletId === wallet.id);
  let totalOpeningBalance = 0;
  let totalCurrentBalance = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalCommissions = 0;
  let totalTransactions = 0;

  walletLines.forEach(line => {
    const balance = calculateLineBalance(line, transactions);
    totalOpeningBalance += balance.openingBalance;
    totalCurrentBalance += balance.currentBalance;
    totalDeposits += balance.totalDeposits;
    totalWithdrawals += balance.totalWithdrawals;
    totalCommissions += balance.totalCommissions;

    const lineTransactions = transactions.filter(tx => tx.lineId === line.id);
    totalTransactions += lineTransactions.length;
  });

  return {
    walletId: wallet.id,
    walletName: wallet.name,
    openingBalance: totalOpeningBalance,
    currentBalance: totalCurrentBalance,
    totalDeposits,
    totalWithdrawals,
    totalCommissions,
    totalTransactions,
    lineCount: walletLines.length
  };
}

/**
 * Calculate comprehensive dashboard statistics
 */
export function calculateDashboardStatistics(
  lines: Line[],
  wallets: Wallet[],
  transactions: Transaction[]
): DashboardStatistics {
  let totalOpeningBalance = 0;
  let totalCurrentBalance = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalCommissions = 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);
  const thisYear = new Date();
  thisYear.setMonth(0, 1);
  thisYear.setHours(0, 0, 0, 0);

  let todayDeposits = 0;
  let todayWithdrawals = 0;
  let todayCommissions = 0;
  let todayTransactionCount = 0;

  let monthlyDeposits = 0;
  let monthlyWithdrawals = 0;
  let monthlyCommissions = 0;
  let monthlyTransactionCount = 0;

  let yearlyDeposits = 0;
  let yearlyWithdrawals = 0;
  let yearlyCommissions = 0;
  let yearlyTransactionCount = 0;

  // Process all lines
  lines.forEach(line => {
    const balance = calculateLineBalance(line, transactions);
    totalOpeningBalance += balance.openingBalance;
    totalCurrentBalance += balance.currentBalance;
    totalDeposits += balance.totalDeposits;
    totalWithdrawals += balance.totalWithdrawals;
    totalCommissions += balance.totalCommissions;
  });

  // Process transactions for time-based statistics
  transactions.forEach(tx => {
    const txDate = new Date(tx.createdAt);
    txDate.setHours(0, 0, 0, 0);

    if (tx.type === 'deposit') {
      if (txDate.getTime() === today.getTime()) {
        todayDeposits += tx.amount;
        todayTransactionCount++;
      }
      if (txDate >= thisMonth) {
        monthlyDeposits += tx.amount;
        monthlyTransactionCount++;
      }
      if (txDate >= thisYear) {
        yearlyDeposits += tx.amount;
        yearlyTransactionCount++;
      }
    } else if (tx.type === 'withdraw') {
      if (txDate.getTime() === today.getTime()) {
        todayWithdrawals += tx.amount;
        todayTransactionCount++;
      }
      if (txDate >= thisMonth) {
        monthlyWithdrawals += tx.amount;
        monthlyTransactionCount++;
      }
      if (txDate >= thisYear) {
        yearlyWithdrawals += tx.amount;
        yearlyTransactionCount++;
      }
    }

    if (txDate.getTime() === today.getTime()) {
      todayCommissions += tx.commission;
    }
    if (txDate >= thisMonth) {
      monthlyCommissions += tx.commission;
    }
    if (txDate >= thisYear) {
      yearlyCommissions += tx.commission;
    }
  });

  return {
    totalOpeningBalance,
    totalCurrentBalance,
    totalDeposits,
    totalWithdrawals,
    totalCommissions,
    totalTransactions: transactions.length,
    walletCount: wallets.length,
    lineCount: lines.length,
    todayStats: {
      deposits: todayDeposits,
      withdrawals: todayWithdrawals,
      commissions: todayCommissions,
      transactionCount: todayTransactionCount
    },
    monthlyStats: {
      deposits: monthlyDeposits,
      withdrawals: monthlyWithdrawals,
      commissions: monthlyCommissions,
      transactionCount: monthlyTransactionCount
    },
    yearlyStats: {
      deposits: yearlyDeposits,
      withdrawals: yearlyWithdrawals,
      commissions: yearlyCommissions,
      transactionCount: yearlyTransactionCount
    }
  };
}

/**
 * Format currency for display
 */
export function formatCurrencyDisplay(amount: number, locale: string = 'ar-EG', currency: string = 'EGP'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Get balance change percentage
 */
export function getBalanceChangePercentage(opening: number, current: number): number {
  if (opening === 0) return 0;
  return ((current - opening) / opening) * 100;
}

/**
 * Determine balance status (positive/negative/neutral)
 */
export function getBalanceStatus(opening: number, current: number): 'positive' | 'negative' | 'neutral' {
  if (current > opening) return 'positive';
  if (current < opening) return 'negative';
  return 'neutral';
}

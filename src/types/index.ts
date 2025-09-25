export interface Wallet {
  id: string;
  name: string;
  icon?: string;
  color: string;
  isDefault: boolean;
  customFields?: CustomField[];
  createdAt: string;
}

export interface CustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'select' | 'checkbox';
  options?: string[];
  required: boolean;
}

export interface LineOwner {
  name: string;
  nationalId: string;
  mobile: string;
}

export interface Line {
  id: string;
  phoneNumber: string;
  walletId: string;
  dailyDepositLimit: number;
  dailyWithdrawLimit: number;
  monthlyDepositLimit: number;
  monthlyWithdrawLimit: number;
  openingBalance: number;
  owner: LineOwner;
  isStarred: boolean;
  customFields?: Record<string, any>;
  createdAt: string;
}

export interface Transaction {
  id: string;
  lineId: string;
  type: 'withdraw' | 'deposit';
  amount: number;
  commission: number;
  customerReceives: number;
  customerWalletNumber?: string;
  customerName: string;
  deliveryStatus: 'delivered' | 'pending';
  notes?: string;
  createdAt: string;
  createdBy: string;
}

export interface TransactionRequest {
  id: string;
  lineId: string;
  userId: string;
  type: 'withdraw' | 'deposit';
  amount: number;
  customerWalletNumber?: string;
  customerName: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  processedAt?: string;
  processedBy?: string;
}

export interface User {
  id: string;
  username: string;
  mobile: string;
  role: 'admin' | 'user';
  isActive: boolean;
  isBlocked: boolean;
  lastLoginAt?: string;
  createdAt: string;
  createdBy?: string;
  blockedAt?: string;
  blockedBy?: string;
  blockReason?: string;
}

export interface UserTransaction {
  id: string;
  userId: string;
  transactionId: string;
  type: 'withdraw' | 'deposit';
  amount: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface UserStatistics {
  userId: string;
  totalTransactions: number;
  totalAmount: number;
  totalDeposits: number;
  totalWithdrawals: number;
  lastTransactionAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionRule {
  id: string;
  type: 'withdraw' | 'deposit';
  minAmount: number;
  maxAmount: number;
  commissionType: 'percentage' | 'fixed';
  value: number;
  isActive: boolean;
  createdAt: string;
}

export interface Statistics {
  todayTransactions: number;
  monthlyTransactions: number;
  yearlyTransactions: number;
  totalTransactions: number;
  todayAmount: number;
  monthlyAmount: number;
  yearlyAmount: number;
  totalAmount: number;
}

export interface LineStatistics extends Statistics {
  lineId: string;
  currentDailyDeposit: number;
  currentDailyWithdraw: number;
  currentMonthlyDeposit: number;
  currentMonthlyWithdraw: number;
  isNearDailyLimit: boolean;
  isNearMonthlyLimit: boolean;
  hasExceededLimit: boolean;
}

export interface NotificationData {
  id: string;
  type: 'transaction_request' | 'transaction_approved' | 'transaction_rejected' | 'limit_warning';
  title: string;
  message: string;
  userId?: string;
  data?: any;
  read: boolean;
  createdAt: string;
}e
xport interface ShortUrl {
  id: string;
  originalUrl: string;
  shortCode: string;
  transactionId: string;
  createdAt: string;
  clicks: number;
}
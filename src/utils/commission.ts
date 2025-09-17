import { CommissionRule } from '../types';

export interface CommissionCalculation {
  commission: number;
  customerReceives: number;
  commissionRule?: CommissionRule;
}

// Default commission rules
export const defaultCommissionRules: Omit<CommissionRule, 'id' | 'createdAt'>[] = [
  // Withdraw rules
  {
    type: 'withdraw',
    minAmount: 0,
    maxAmount: 499,
    commissionType: 'fixed',
    value: 5,
    isActive: true
  },
  {
    type: 'withdraw',
    minAmount: 500,
    maxAmount: 999,
    commissionType: 'fixed',
    value: 10,
    isActive: true
  },
  {
    type: 'withdraw',
    minAmount: 1000,
    maxAmount: Number.MAX_SAFE_INTEGER,
    commissionType: 'percentage',
    value: 1,
    isActive: true
  },
  // Deposit rules
  {
    type: 'deposit',
    minAmount: 0,
    maxAmount: 499,
    commissionType: 'fixed',
    value: 5,
    isActive: true
  },
  {
    type: 'deposit',
    minAmount: 500,
    maxAmount: Number.MAX_SAFE_INTEGER,
    commissionType: 'fixed',
    value: 0,
    isActive: true
  }
];

export function calculateCommission(
  amount: number,
  type: 'withdraw' | 'deposit',
  rules: CommissionRule[]
): CommissionCalculation {
  // Find applicable rule
  const applicableRule = rules
    .filter(rule => 
      rule.type === type && 
      rule.isActive &&
      amount >= rule.minAmount && 
      amount <= rule.maxAmount
    )
    .sort((a, b) => a.minAmount - b.minAmount)[0];

  if (!applicableRule) {
    return {
      commission: 0,
      customerReceives: amount, // العميل يستلم المبلغ كاملاً بدون خصم العمولة
      commissionRule: undefined
    };
  }

  let commission = 0;
  if (applicableRule.commissionType === 'percentage') {
    commission = (amount * applicableRule.value) / 100;
  } else {
    commission = applicableRule.value;
  }

  // العميل يستلم المبلغ كاملاً - العمولة منفصلة ولا تخصم من المبلغ
  const customerReceives = amount - commission;

  return {
    commission,
    customerReceives,
    commissionRule: applicableRule
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0
  }).format(amount);
}

export function isNearLimit(current: number, limit: number, threshold: number = 0.8): boolean {
  return (current / limit) >= threshold;
}

export function hasExceededLimit(current: number, limit: number): boolean {
  return current > limit;
}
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
  rules: CommissionRule[],
  defaultCommissionRate: number = 2
): CommissionCalculation {
  // التحقق من صحة المدخلات
  if (amount <= 0) {
    return {
      commission: 0,
      customerReceives: amount,
      commissionRule: undefined
    };
  }

  // البحث عن قاعدة عمولة مطابقة
  const applicableRule = rules
    .filter(rule => 
      rule.type === type && 
      rule.isActive &&
      amount >= rule.minAmount && 
      amount <= rule.maxAmount
    )
    .sort((a, b) => a.minAmount - b.minAmount)[0];

  let commission = 0;
  let commissionRule: CommissionRule | undefined = applicableRule;

  if (applicableRule) {
    // استخدام قاعدة العمولة المطابقة
    if (applicableRule.commissionType === 'percentage') {
      commission = (amount * applicableRule.value) / 100;
    } else {
      commission = applicableRule.value;
    }
  } else {
    // إذا لم توجد قاعدة مطابقة، استخدم المعدل الافتراضي من إعدادات النظام
    commission = (amount * defaultCommissionRate) / 100;
    commissionRule = undefined;
  }

  // التأكد من أن العمولة لا تتجاوز المبلغ
  commission = Math.min(commission, amount);
  commission = Math.max(0, commission); // التأكد من أن العمولة لا تكون سالبة

  // العميل يستلم المبلغ بعد خصم العمولة
  const customerReceives = Math.max(0, amount - commission);

  return {
    commission: Math.round(commission * 100) / 100, // تقريب إلى منزلتين عشريتين
    customerReceives: Math.round(customerReceives * 100) / 100,
    commissionRule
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
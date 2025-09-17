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
  // التحقق من صحة المدخلات
  if (amount <= 0) {
    return {
      commission: 0,
      customerReceives: amount,
      commissionRule: undefined
    };
  }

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
    // إذا لم توجد قاعدة مطابقة، استخدم عمولة افتراضية
    const defaultCommission = type === 'withdraw' ? 
      (amount >= 1000 ? amount * 0.01 : 5) : // 1% للمبالغ الكبيرة أو 5 جنيه
      (amount >= 500 ? 0 : 5); // مجاني للإيداع الكبير أو 5 جنيه
    
    return {
      commission: defaultCommission,
      customerReceives: Math.max(0, amount - defaultCommission),
      commissionRule: undefined
    };
  }

  let commission = 0;
  if (applicableRule.commissionType === 'percentage') {
    commission = (amount * applicableRule.value) / 100;
  } else {
    commission = applicableRule.value;
  }

  // التأكد من أن العمولة لا تتجاوز المبلغ
  commission = Math.min(commission, amount);

  // العميل يستلم المبلغ بعد خصم العمولة
  const customerReceives = Math.max(0, amount - commission);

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
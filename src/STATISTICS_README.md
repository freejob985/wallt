# إحصائيات الأرصدة والعمليات - دليل الاستخدام

## نظرة عامة

تم إضافة نظام شامل للإحصائيات يتابع الأرصدة والعمليات عبر جميع المحافظ والخطوط في الوقت الفعلي.

## المميزات

### 1. الأرصدة (Balances)

#### الرصيد الافتتاحي (Opening Balance)
- رصيد أولي لكل خط عند الإنشاء
- يمكن تعديله من نموذج إضافة/تعديل الخط
- يعتبر نقطة البداية للحسابات

#### الرصيد الحالي (Current Balance)
- يُحسب تلقائياً حسب الصيغة:
  ```
  الرصيد الحالي = الرصيد الافتتاحي + الإيداعات - السحوبات
  ```
- يتحدث مع كل عملية جديدة
- لا يمكن أن يكون أقل من صفر

### 2. نوع العملية (Transaction Type)
- **سحب (Withdraw)**: تقليل الرصيد
- **إيداع (Deposit)**: زيادة الرصيد

### 3. الإحصائيات الشاملة

#### على مستوى اللوحة الرئيسية:
- إجمالي الأرصدة الافتتاحية لجميع الخطوط
- إجمالي الأرصدة الحالية لجميع الخطوط
- إجمالي المبالغ المودعة
- إجمالي المبالغ المسحوبة
- إجمالي العمولات المحصلة

#### إحصائيات زمنية:
- **إحصائيات اليوم**: عمليات اليوم الحالي
- **إحصائيات الشهر**: عمليات الشهر الحالي
- **إحصائيات السنة**: عمليات السنة الحالية

#### على مستوى المحفظة:
- الأرصدة والعمليات لكل محفظة بشكل منفصل
- عدد الخطوط في المحفظة
- إجمالي العمليات

## الملفات المضافة

### 1. `src/utils/statisticsUtils.ts`
يحتوي على الدوال الأساسية لحساب الإحصائيات:

```typescript
// حساب رصيد خط واحد
calculateLineBalance(line: Line, transactions: Transaction[]): BalanceInfo

// حساب إحصائيات محفظة
calculateWalletStatistics(wallet: Wallet, lines: Line[], transactions: Transaction[]): WalletStatistics

// حساب الإحصائيات الشاملة
calculateDashboardStatistics(lines: Line[], wallets: Wallet[], transactions: Transaction[]): DashboardStatistics

// تنسيق العملة
formatCurrencyDisplay(amount: number, locale?: string, currency?: string): string

// حساب نسبة التغير
getBalanceChangePercentage(opening: number, current: number): number

// تحديد حالة الرصيد
getBalanceStatus(opening: number, current: number): 'positive' | 'negative' | 'neutral'
```

### 2. `src/components/Common/BalanceStats.tsx`
مكون لعرض إحصائيات الأرصدة بشكل بصري جميل:
- عرض الرصيد الافتتاحي والحالي
- عرض الإيداعات والسحوبات
- عرض العمولات
- مؤشرات بصرية لحالة الرصيد

### 3. `src/components/Statistics/AdvancedStatistics.tsx`
مكون شامل للإحصائيات يعرض:
- ملخص سريع (عدد المحافظ والخطوط والعمليات)
- إجمالي الأرصدة والعمليات
- إحصائيات يومية وشهرية وسنوية
- إحصائيات منفصلة لكل محفظة
- جدول ملخصي لجميع المحافظ

## طريقة الاستخدام

### 1. عرض الإحصائيات الشاملة

```tsx
import { AdvancedStatistics } from '@/components/Statistics/AdvancedStatistics';

export function StatisticsPage() {
  return <AdvancedStatistics />;
}
```

### 2. عرض إحصائيات محدودة

```tsx
import { BalanceStats } from '@/components/Common/BalanceStats';

export function WalletDetails() {
  return (
    <BalanceStats
      openingBalance={10000}
      currentBalance={12000}
      totalDeposits={5000}
      totalWithdrawals={3000}
      totalCommissions={500}
    />
  );
}
```

### 3. حساب الإحصائيات يدوياً

```typescript
import { 
  calculateLineBalance, 
  calculateWalletStatistics,
  calculateDashboardStatistics 
} from '@/utils/statisticsUtils';

// للخط الواحد
const lineBalance = calculateLineBalance(line, transactions);

// للمحفظة
const walletStats = calculateWalletStatistics(wallet, lines, transactions);

// للوحة التحكم
const dashboardStats = calculateDashboardStatistics(lines, wallets, transactions);
```

## البيانات المتتبعة

### للخط الواحد:
```typescript
{
  openingBalance: number;      // الرصيد الافتتاحي
  currentBalance: number;      // الرصيد الحالي
  totalDeposits: number;       // إجمالي الإيداعات
  totalWithdrawals: number;    // إجمالي السحوبات
  totalCommissions: number;    // إجمالي العمولات
}
```

### للمحفظة:
```typescript
{
  walletId: string;
  walletName: string;
  openingBalance: number;
  currentBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommissions: number;
  totalTransactions: number;
  lineCount: number;
}
```

### للوحة التحكم:
```typescript
{
  totalOpeningBalance: number;
  totalCurrentBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalCommissions: number;
  totalTransactions: number;
  walletCount: number;
  lineCount: number;
  todayStats: { deposits, withdrawals, commissions, transactionCount };
  monthlyStats: { deposits, withdrawals, commissions, transactionCount };
  yearlyStats: { deposits, withdrawals, commissions, transactionCount };
}
```

## تحديث الإحصائيات

الإحصائيات تُحدَّث تلقائياً عند:
1. إضافة عملية جديدة (سحب/إيداع)
2. تعديل أو حذف عملية
3. إضافة خط جديد
4. تغيير الرصيد الافتتاحي

## التكامل مع الأنظمة الأخرى

### في AdminDashboard:
```tsx
// يمكن استخدام calculateDashboardStatistics لتحديث الإحصائيات المعروضة
const stats = calculateDashboardStatistics(lines, wallets, transactions);
```

### في TransactionForm:
```tsx
// عند إضافة عملية جديدة، تُحدَّث الأرصدة تلقائياً
const newBalance = calculateLineBalance(updatedLine, updatedTransactions);
```

## التنسيق والعرض

- جميع المبالغ معروضة بصيغة عملة مصرية (جنيه)
- استخدام ألوان مختلفة لتمييز العمليات:
  - **أخضر**: الإيداعات والأرصدة الموجبة
  - **أحمر/برتقالي**: السحوبات والأرصدة السالبة
  - **أزرق/بنفسجي**: الإجمالية والعمولات
  - **أصفر**: التحذيرات والملاحظات

## ملاحظات مهمة

1. **الرصيد الحالي لا يمكن أن يكون سالباً** - يتم تعيينه إلى 0 إذا كان المجموع سالباً
2. **حساب الإحصائيات يعتمد على التاريخ** - التواريخ تُقارن بنقطة زمنية محددة
3. **جميع الحسابات تتم على الخادم** - لضمان الدقة والأمان
4. **يمكن تطبيق فلاتر إضافية** - لتصفية الإحصائيات حسب الفترة الزمنية أو المحفظة

## أمثلة إضافية

### حساب معدل العمولة
```typescript
const commissionRate = (stats.totalCommissions / stats.totalDeposits) * 100;
```

### حساب نسبة السحب من الإيداعات
```typescript
const withdrawalRatio = (stats.totalWithdrawals / stats.totalDeposits) * 100;
```

### تحديد أفضل محفظة بالأداء
```typescript
const bestWallet = walletStats.reduce((a, b) => 
  a.totalTransactions > b.totalTransactions ? a : b
);
```

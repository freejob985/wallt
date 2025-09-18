# Common Components

## CustomerAutoComplete

مكون البحث التلقائي للعملاء مع إمكانية التنقل بالأسهم واختيار القيمة المناسبة.

### المميزات

- **البحث التلقائي**: يبحث في قاعدة البيانات عن العملاء بناءً على الاسم أو رقم الهاتف
- **التنقل بالأسهم**: يمكن التنقل في قائمة النتائج باستخدام مفاتيح الأسهم
- **اختيار سهل**: يمكن اختيار العميل بالضغط على Enter أو النقر بالماوس
- **واجهة مستخدم جميلة**: تصميم حديث ومتجاوب مع الأجهزة المختلفة
- **دعم اللغة العربية**: واجهة باللغة العربية مع دعم RTL

### الاستخدام

```tsx
import { CustomerAutoComplete } from '../Common';

function MyComponent() {
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    if (customer) {
      setCustomerName(customer.name);
    }
  };

  return (
    <CustomerAutoComplete
      value={customerName}
      onChange={setCustomerName}
      onCustomerSelect={handleCustomerSelect}
      placeholder="ابحث عن العميل..."
      className="w-full"
    />
  );
}
```

### الخصائص

| الخاصية | النوع | الوصف |
|---------|-------|--------|
| `value` | `string` | القيمة الحالية للبحث |
| `onChange` | `(value: string) => void` | دالة تحديث القيمة |
| `onCustomerSelect` | `(customer: Customer \| null) => void` | دالة اختيار العميل |
| `placeholder` | `string` | نص النص التوضيحي |
| `className` | `string` | CSS classes إضافية |
| `disabled` | `boolean` | تعطيل المكون |

### واجهة العميل

```tsx
interface Customer {
  id: string;
  name: string;
  mobile: string;
  username?: string;
}
```

### التفاعل مع لوحة المفاتيح

- **Arrow Down**: الانتقال للعنصر التالي
- **Arrow Up**: الانتقال للعنصر السابق
- **Enter**: اختيار العنصر المحدد
- **Escape**: إغلاق القائمة المنسدلة

### التفاعل مع الماوس

- **النقر على العنصر**: اختيار العميل
- **النقر خارج المكون**: إغلاق القائمة المنسدلة
- **النقر على زر X**: مسح الاختيار

### التخصيص

يمكن تخصيص المظهر باستخدام Tailwind CSS classes:

```tsx
<CustomerAutoComplete
  className="w-full border-2 border-blue-300 rounded-xl"
  // ... other props
/>
```

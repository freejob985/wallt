import toast from 'react-hot-toast';
import Swal from 'sweetalert2';

// Toast notifications
export const showSuccess = (message: string) => {
  toast.success(message, {
    duration: 4000,
    position: 'top-center',
    style: {
      background: '#10B981',
      color: 'white',
      fontFamily: 'Tajawal, Cairo, sans-serif',
      fontSize: '14px',
      borderRadius: '8px',
      padding: '12px 16px',
    },
  });
};

export const showError = (message: string) => {
  toast.error(message, {
    duration: 4000,
    position: 'top-center',
    style: {
      background: '#EF4444',
      color: 'white',
      fontFamily: 'Tajawal, Cairo, sans-serif',
      fontSize: '14px',
      borderRadius: '8px',
      padding: '12px 16px',
    },
  });
};

export const showWarning = (message: string) => {
  toast(message, {
    duration: 4000,
    position: 'top-center',
    icon: '⚠️',
    style: {
      background: '#F59E0B',
      color: 'white',
      fontFamily: 'Tajawal, Cairo, sans-serif',
      fontSize: '14px',
      borderRadius: '8px',
      padding: '12px 16px',
    },
  });
};

export const showInfo = (message: string) => {
  toast(message, {
    duration: 4000,
    position: 'top-center',
    icon: 'ℹ️',
    style: {
      background: '#3B82F6',
      color: 'white',
      fontFamily: 'Tajawal, Cairo, sans-serif',
      fontSize: '14px',
      borderRadius: '8px',
      padding: '12px 16px',
    },
  });
};

// SweetAlert2 configurations
export const confirmDelete = async (title: string = 'هل أنت متأكد؟', text: string = 'لن تتمكن من التراجع عن هذا الإجراء!'): Promise<boolean> => {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#EF4444',
    cancelButtonColor: '#6B7280',
    confirmButtonText: 'نعم، احذف',
    cancelButtonText: 'إلغاء',
    fontFamily: 'Tajawal, Cairo, sans-serif',
    customClass: {
      popup: 'rtl-popup',
    },
  });

  return result.isConfirmed;
};

export const confirmAction = async (title: string, text: string, confirmText: string = 'تأكيد'): Promise<boolean> => {
  const result = await Swal.fire({
    title,
    text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#3B82F6',
    cancelButtonColor: '#6B7280',
    confirmButtonText: confirmText,
    cancelButtonText: 'إلغاء',
    fontFamily: 'Tajawal, Cairo, sans-serif',
    customClass: {
      popup: 'rtl-popup',
    },
  });

  return result.isConfirmed;
};

export const showTransactionConfirm = async (
  type: 'withdraw' | 'deposit',
  amount: number,
  commission: number,
  customerReceives: number
): Promise<boolean> => {
  const typeText = type === 'withdraw' ? 'سحب' : 'إيداع';
  
  const result = await Swal.fire({
    title: 'تأكيد العملية',
    html: `
      <div class="text-right" style="font-family: 'Tajawal', 'Cairo', sans-serif;">
        <div class="mb-4">
          <div class="bg-gray-50 p-4 rounded-lg">
            <div class="flex justify-between mb-2">
              <span>نوع العملية:</span>
              <span class="font-bold">${typeText}</span>
            </div>
            <div class="flex justify-between mb-2">
              <span>المبلغ:</span>
              <span class="font-bold">${amount.toLocaleString('ar-EG')} ج.م</span>
            </div>
            <div class="flex justify-between mb-2">
              <span>العمولة:</span>
              <span class="font-bold text-red-600">${commission.toLocaleString('ar-EG')} ج.م</span>
            </div>
            <div class="flex justify-between border-t pt-2">
              <span class="font-bold">يستلم العميل:</span>
              <span class="font-bold text-green-600">${customerReceives.toLocaleString('ar-EG')} ج.م</span>
            </div>
          </div>
        </div>
        <p class="text-gray-600">هل أنت متأكد من تنفيذ هذه العملية؟</p>
      </div>
    `,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#10B981',
    cancelButtonColor: '#6B7280',
    confirmButtonText: 'تأكيد العملية',
    cancelButtonText: 'رجوع',
    fontFamily: 'Tajawal, Cairo, sans-serif',
    customClass: {
      popup: 'rtl-popup',
    },
  });

  return result.isConfirmed;
};

// Add custom CSS for RTL support
const style = document.createElement('style');
style.textContent = `
  .rtl-popup {
    direction: rtl;
    text-align: right;
  }
  .rtl-popup .swal2-title {
    text-align: center;
  }
  .rtl-popup .swal2-content {
    text-align: right;
  }
`;
document.head.appendChild(style);
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import QRCode from 'qrcode';
import { Transaction, Line, Wallet } from '../types';
import { formatDate, formatCurrency } from './dateUtils';
import { createShortUrl } from './urlShortener';

// Generate QR Code for transaction
export const generateQRCode = async (data: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(data, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    return '';
  }
};

// Generate shareable link for transaction (short URL)
export const generateShareableLink = async (transactionId: string): Promise<string> => {
  try {
    return await createShortUrl(transactionId);
  } catch (error) {
    console.error('Error creating short URL, falling back to long URL:', error);
    const baseUrl = window.location.origin;
    return `${baseUrl}/transaction/${transactionId}`;
  }
};

// Generate long shareable link for transaction (fallback)
export const generateLongShareableLink = (transactionId: string): string => {
  const baseUrl = window.location.origin;
  return `${baseUrl}/transaction/${transactionId}`;
};

// Generate WhatsApp share link with short URL
export const generateWhatsAppLink = async (transaction: Transaction, line: Line, wallet: Wallet): Promise<string> => {
  const typeText = transaction.type === 'withdraw' ? 'سحب' : 'إيداع';
  const shortUrl = await generateShareableLink(transaction.id);
  
  const message = `
🏦 تفاصيل العملية

📱 الخط: ${line.phoneNumber}
💳 المحفظة: ${wallet.name}
📊 نوع العملية: ${typeText}
💰 المبلغ: ${formatCurrency(transaction.amount)}
💸 العمولة: ${formatCurrency(transaction.commission)}
✅ يستلم العميل: ${formatCurrency(transaction.customerReceives)}
👤 اسم العميل: ${transaction.customerName}
📞 رقم العميل: ${transaction.customerWalletNumber || 'غير محدد'}
📅 التاريخ: ${formatDate(transaction.createdAt)}
📋 الحالة: ${transaction.deliveryStatus === 'delivered' ? 'تم التسليم ✅' : 'لم يتم التسليم ⏳'}
${transaction.notes ? `📝 ملاحظات: ${transaction.notes}` : ''}

🔗 رابط التفاصيل: ${shortUrl}

نظام إدارة المحافظ 💼
  `.trim();

  return `https://wa.me/?text=${encodeURIComponent(message)}`;
};

// Export transaction to PDF
export const exportTransactionToPDF = async (
  transaction: Transaction,
  line: Line,
  wallet: Wallet
): Promise<void> => {
  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Add Arabic font support (you might need to add a custom font)
    pdf.setFont('helvetica');
    
    // Header
    pdf.setFontSize(20);
    pdf.text('تفاصيل العملية', 105, 20, { align: 'center' });
    
    // QR Code with short URL
    const shortUrl = await generateShareableLink(transaction.id);
    const qrCode = await generateQRCode(shortUrl);
    if (qrCode) {
      pdf.addImage(qrCode, 'PNG', 160, 30, 30, 30);
    }
    
    // Transaction details
    pdf.setFontSize(12);
    let yPos = 70;
    
    const details = [
      ['رقم العملية:', transaction.id],
      ['نوع العملية:', transaction.type === 'withdraw' ? 'سحب' : 'إيداع'],
      ['رقم الخط:', line.phoneNumber],
      ['المحفظة:', wallet.name],
      ['المبلغ:', formatCurrency(transaction.amount)],
      ['العمولة:', formatCurrency(transaction.commission)],
      ['يستلم العميل:', formatCurrency(transaction.customerReceives)],
      ['اسم العميل:', transaction.customerName],
      ['رقم العميل:', transaction.customerWalletNumber || 'غير محدد'],
      ['التاريخ:', formatDate(transaction.createdAt)],
      ['الحالة:', transaction.deliveryStatus === 'delivered' ? 'تم التسليم' : 'لم يتم التسليم'],
    ];

    if (transaction.notes) {
      details.push(['ملاحظات:', transaction.notes]);
    }

    details.forEach(([label, value]) => {
      pdf.text(`${label} ${value}`, 20, yPos);
      yPos += 10;
    });

    // Footer
    pdf.setFontSize(10);
    pdf.text('نظام إدارة المحافظ', 105, 280, { align: 'center' });
    pdf.text(new Date().toLocaleDateString('ar-EG'), 105, 285, { align: 'center' });

    // Save PDF
    pdf.save(`transaction-${transaction.id}.pdf`);
  } catch (error) {
    console.error('Error exporting PDF:', error);
    throw new Error('فشل في تصدير ملف PDF');
  }
};

// Export transactions to Excel
export const exportTransactionsToExcel = (
  transactions: Transaction[],
  lines: Line[],
  wallets: Wallet[]
): void => {
  try {
    const data = transactions.map(transaction => {
      const line = lines.find(l => l.id === transaction.lineId);
      const wallet = wallets.find(w => w.id === line?.walletId);
      
      return {
        'رقم العملية': transaction.id,
        'نوع العملية': transaction.type === 'withdraw' ? 'سحب' : 'إيداع',
        'رقم الخط': line?.phoneNumber || '',
        'المحفظة': wallet?.name || '',
        'المبلغ': transaction.amount,
        'العمولة': transaction.commission,
        'يستلم العميل': transaction.customerReceives,
        'اسم العميل': transaction.customerName,
        'رقم العميل': transaction.customerWalletNumber || '',
        'التاريخ': formatDate(transaction.createdAt),
        'الحالة': transaction.deliveryStatus === 'delivered' ? 'تم التسليم' : 'لم يتم التسليم',
        'ملاحظات': transaction.notes || ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'العمليات');

    // Auto-size columns
    const colWidths = Object.keys(data[0] || {}).map(key => ({
      wch: Math.max(key.length, 15)
    }));
    worksheet['!cols'] = colWidths;

    XLSX.writeFile(workbook, `transactions-${new Date().toISOString().split('T')[0]}.xlsx`);
  } catch (error) {
    console.error('Error exporting Excel:', error);
    throw new Error('فشل في تصدير ملف Excel');
  }
};

// Copy transaction details to clipboard with short URL
export const copyTransactionDetails = async (
  transaction: Transaction,
  line: Line,
  wallet: Wallet
): Promise<void> => {
  const typeText = transaction.type === 'withdraw' ? 'سحب' : 'إيداع';
  const shortUrl = await generateShareableLink(transaction.id);
  
  const details = `
تفاصيل العملية

رقم العملية: ${transaction.id}
نوع العملية: ${typeText}
رقم الخط: ${line.phoneNumber}
المحفظة: ${wallet.name}
المبلغ: ${formatCurrency(transaction.amount)}
العمولة: ${formatCurrency(transaction.commission)}
يستلم العميل: ${formatCurrency(transaction.customerReceives)}
اسم العميل: ${transaction.customerName}
رقم العميل: ${transaction.customerWalletNumber || 'غير محدد'}
التاريخ: ${formatDate(transaction.createdAt)}
الحالة: ${transaction.deliveryStatus === 'delivered' ? 'تم التسليم' : 'لم يتم التسليم'}
${transaction.notes ? `ملاحظات: ${transaction.notes}` : ''}

🔗 الرابط: ${shortUrl}
  `.trim();

  try {
    await navigator.clipboard.writeText(details);
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    throw new Error('فشل في نسخ التفاصيل');
  }
};
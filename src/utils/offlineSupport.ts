/**
 * Utility functions for offline support without Service Workers
 * This is a fallback for environments like StackBlitz where Service Workers aren't supported
 */

// Cache keys
const CACHE_KEYS = {
  LINES: 'offline-lines',
  WALLETS: 'offline-wallets',
  TRANSACTIONS: 'offline-transactions',
  LAST_SYNC: 'offline-last-sync'
};

// Save data to localStorage
export function saveOfflineData(lines: any[], wallets: any[], transactions: any[]) {
  try {
    localStorage.setItem(CACHE_KEYS.LINES, JSON.stringify(lines));
    localStorage.setItem(CACHE_KEYS.WALLETS, JSON.stringify(wallets));
    localStorage.setItem(CACHE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    localStorage.setItem(CACHE_KEYS.LAST_SYNC, Date.now().toString());
    
    console.log('Data saved for offline use');
    return true;
  } catch (error) {
    console.error('Failed to save offline data:', error);
    return false;
  }
}

// Get cached data
export function getOfflineData() {
  try {
    const lines = JSON.parse(localStorage.getItem(CACHE_KEYS.LINES) || '[]');
    const wallets = JSON.parse(localStorage.getItem(CACHE_KEYS.WALLETS) || '[]');
    const transactions = JSON.parse(localStorage.getItem(CACHE_KEYS.TRANSACTIONS) || '[]');
    const lastSync = localStorage.getItem(CACHE_KEYS.LAST_SYNC);
    
    return {
      lines,
      wallets,
      transactions,
      lastSync: lastSync ? new Date(Number(lastSync)) : null,
      hasOfflineData: !!(lines.length || wallets.length || transactions.length)
    };
  } catch (error) {
    console.error('Failed to load offline data:', error);
    return {
      lines: [],
      wallets: [],
      transactions: [],
      lastSync: null,
      hasOfflineData: false
    };
  }
}

// Check if we're offline
export function isOffline() {
  return !navigator.onLine;
}

// Add offline event listeners
export function setupOfflineListeners(
  onOffline: () => void,
  onOnline: () => void
) {
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  
  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
  };
}

// Create an offline notification
export function showOfflineNotification(isOffline: boolean) {
  const existingNotification = document.getElementById('offline-notification');
  if (existingNotification) {
    document.body.removeChild(existingNotification);
  }
  
  if (isOffline) {
    const notification = document.createElement('div');
    notification.id = 'offline-notification';
    notification.className = 'offline-notification';
    notification.style.position = 'fixed';
    notification.style.top = '0';
    notification.style.left = '0';
    notification.style.right = '0';
    notification.style.backgroundColor = '#f87171';
    notification.style.color = 'white';
    notification.style.textAlign = 'center';
    notification.style.padding = '8px';
    notification.style.zIndex = '9999';
    notification.style.fontWeight = 'bold';
    notification.style.direction = 'rtl';
    notification.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
    
    // Create icon element
    const iconSpan = document.createElement('span');
    iconSpan.innerHTML = '📶';
    iconSpan.style.marginLeft = '8px';
    
    // Create text element
    const textSpan = document.createElement('span');
    textSpan.innerText = 'أنت غير متصل بالإنترنت. يتم استخدام البيانات المخزنة محليًا.';
    
    notification.appendChild(iconSpan);
    notification.appendChild(textSpan);
    
    document.body.appendChild(notification);
    
    // Add click handler to dismiss
    notification.addEventListener('click', () => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    });
  }
}

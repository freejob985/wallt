import { messaging } from '../lib/firebase';
import { getToken, onMessage } from 'firebase/messaging';

export async function requestNotificationPermission(): Promise<string | null> {
  try {
    if (!messaging) return null;
    
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: 'YOUR_VAPID_KEY' // You'll need to add this to Firebase
      });
      return token;
    }
    return null;
  } catch (error) {
    console.error('Error getting notification permission:', error);
    return null;
  }
}

export function setupNotificationListener(callback: (payload: any) => void) {
  if (!messaging) return;
  
  onMessage(messaging, (payload) => {
    console.log('Message received:', payload);
    callback(payload);
    
    // Show browser notification
    if (payload.notification) {
      new Notification(payload.notification.title || 'إشعار جديد', {
        body: payload.notification.body,
        icon: '/icon-192.png',
        badge: '/icon-192.png'
      });
    }
  });
}

export function showLocalNotification(title: string, body: string, data?: any) {
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    navigator.serviceWorker.ready.then((registration) => {
      registration.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        data,
        actions: [
          {
            action: 'view',
            title: 'عرض'
          },
          {
            action: 'close',
            title: 'إغلاق'
          }
        ]
      });
    });
  } else {
    // Fallback to browser notification
    new Notification(title, {
      body,
      icon: '/icon-192.png'
    });
  }
}
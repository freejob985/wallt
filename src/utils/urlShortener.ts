// URL Shortener utility for transaction links
import { ref, set, get, push } from 'firebase/database';
import { database } from '../lib/firebase';
import { ShortUrl } from '../types';

// Generate a short code (6 characters)
const generateShortCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Create a short URL for a transaction
export const createShortUrl = async (transactionId: string): Promise<string> => {
  try {
    // Check if short URL already exists for this transaction
    const existingRef = ref(database, 'shortUrls');
    const existingSnapshot = await get(existingRef);
    
    if (existingSnapshot.exists()) {
      const shortUrls = existingSnapshot.val();
      const existing = Object.values(shortUrls).find(
        (url: any) => url.transactionId === transactionId
      ) as ShortUrl | undefined;
      
      if (existing) {
        return `${window.location.origin}/s/${existing.shortCode}`;
      }
    }

    // Generate new short code
    let shortCode = generateShortCode();
    let attempts = 0;
    const maxAttempts = 10;

    // Ensure uniqueness
    while (attempts < maxAttempts) {
      const shortUrlRef = ref(database, `shortUrls/${shortCode}`);
      const snapshot = await get(shortUrlRef);
      
      if (!snapshot.exists()) {
        break;
      }
      
      shortCode = generateShortCode();
      attempts++;
    }

    if (attempts >= maxAttempts) {
      throw new Error('فشل في إنشاء رمز قصير فريد');
    }

    // Create short URL record
    const originalUrl = `${window.location.origin}/transaction/${transactionId}`;
    const shortUrlData: Omit<ShortUrl, 'id'> = {
      originalUrl,
      shortCode,
      transactionId,
      createdAt: new Date().toISOString(),
      clicks: 0
    };

    await set(ref(database, `shortUrls/${shortCode}`), shortUrlData);

    return `${window.location.origin}/s/${shortCode}`;
  } catch (error) {
    console.error('Error creating short URL:', error);
    throw new Error('فشل في إنشاء الرابط القصير');
  }
};

// Get original URL from short code
export const getOriginalUrl = async (shortCode: string): Promise<string | null> => {
  try {
    const shortUrlRef = ref(database, `shortUrls/${shortCode}`);
    const snapshot = await get(shortUrlRef);
    
    if (!snapshot.exists()) {
      return null;
    }

    const shortUrlData = snapshot.val() as ShortUrl;
    
    // Increment click count
    await set(ref(database, `shortUrls/${shortCode}/clicks`), shortUrlData.clicks + 1);
    
    return shortUrlData.originalUrl;
  } catch (error) {
    console.error('Error getting original URL:', error);
    return null;
  }
};

// Get short URL analytics
export const getShortUrlAnalytics = async (shortCode: string): Promise<ShortUrl | null> => {
  try {
    const shortUrlRef = ref(database, `shortUrls/${shortCode}`);
    const snapshot = await get(shortUrlRef);
    
    if (!snapshot.exists()) {
      return null;
    }

    return { ...snapshot.val(), id: shortCode } as ShortUrl;
  } catch (error) {
    console.error('Error getting short URL analytics:', error);
    return null;
  }
};

// Delete short URL
export const deleteShortUrl = async (shortCode: string): Promise<void> => {
  try {
    await set(ref(database, `shortUrls/${shortCode}`), null);
  } catch (error) {
    console.error('Error deleting short URL:', error);
    throw new Error('فشل في حذف الرابط القصير');
  }
};

// Get all short URLs for a transaction
export const getTransactionShortUrls = async (transactionId: string): Promise<ShortUrl[]> => {
  try {
    const shortUrlsRef = ref(database, 'shortUrls');
    const snapshot = await get(shortUrlsRef);
    
    if (!snapshot.exists()) {
      return [];
    }

    const shortUrls = snapshot.val();
    return Object.entries(shortUrls)
      .filter(([_, url]: [string, any]) => url.transactionId === transactionId)
      .map(([id, url]: [string, unknown]) => ({ ...url, id } as ShortUrl));
  } catch (error) {
    console.error('Error getting transaction short URLs:', error);
    return [];
  }
};
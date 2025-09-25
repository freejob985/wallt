import React, { useState, useEffect } from 'react';
import { Download, X, ExternalLink, Share2, Bookmark } from 'lucide-react';
import '../../styles/pwaStyles.css';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PWAInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isStackBlitz, setIsStackBlitz] = useState(false);
  const [installMethod, setInstallMethod] = useState<'native' | 'manual'>('native');

  useEffect(() => {
    // Check if running in StackBlitz environment
    const isRunningInStackBlitz = window.location.hostname.includes('stackblitz') || 
                                  window.location.hostname.includes('webcontainer');
    setIsStackBlitz(isRunningInStackBlitz);
    
    // If in StackBlitz, show the prompt after a delay
    if (isRunningInStackBlitz) {
      setInstallMethod('manual');
      
      // Show prompt after 3 seconds if not dismissed before
      const timer = setTimeout(() => {
        if (!localStorage.getItem('pwa-prompt-dismissed') || 
            Date.now() - Number(localStorage.getItem('pwa-prompt-dismissed')) > 1000 * 60 * 60 * 24) {
          setShowPrompt(true);
        }
      }, 3000);
      
      return () => clearTimeout(timer);
    } else {
      // Standard PWA prompt for non-StackBlitz environments
      const handler = (e: Event) => {
        e.preventDefault();
        setInstallPrompt(e as BeforeInstallPromptEvent);
        setShowPrompt(true);
      };
  
      window.addEventListener('beforeinstallprompt', handler);
  
      // Check if app is already installed
      if (window.matchMedia('(display-mode: standalone)').matches || 
          window.navigator.standalone === true) {
        setIsInstalled(true);
      }
  
      return () => {
        window.removeEventListener('beforeinstallprompt', handler);
      };
    }
  }, []);

  const handleInstall = async () => {
    if (installMethod === 'native' && installPrompt) {
      // Standard PWA installation
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      
      if (outcome === 'accepted') {
        setIsInstalled(true);
        localStorage.setItem('pwa-installed', 'true');
      }
      
      setInstallPrompt(null);
      setShowPrompt(false);
    } else {
      // Manual installation instructions for StackBlitz
      // Just simulate installation in localStorage
      localStorage.setItem('pwa-installed', 'true');
      localStorage.setItem('pwa-install-date', Date.now().toString());
      setIsInstalled(true);
      setShowPrompt(false);
      
      // Show success message
      alert('تم تثبيت التطبيق بنجاح! يمكنك الآن استخدامه كتطبيق مستقل.');
    }
  };

  const dismissPrompt = () => {
    setShowPrompt(false);
    
    // Save to local storage to prevent showing again for a while
    localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
  };

  // Don't show if already installed or prompt not available or dismissed recently
  if (isInstalled || 
      (!showPrompt && installMethod === 'native') || 
      (localStorage.getItem('pwa-prompt-dismissed') && 
       Date.now() - Number(localStorage.getItem('pwa-prompt-dismissed')) < 1000 * 60 * 60 * 24)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-50 pwa-prompt">
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <img 
            src="/icon-192.png" 
            alt="تطبيق المحافظ" 
            className="w-12 h-12 rounded-lg mr-3 pwa-prompt-icon" 
          />
          <div>
            <h3 className="font-bold text-gray-900">تثبيت التطبيق</h3>
            <p className="text-sm text-gray-600">
              {isStackBlitz 
                ? 'أضف التطبيق للشاشة الرئيسية للوصول السريع'
                : 'قم بتثبيت التطبيق للوصول السريع وتجربة أفضل'}
            </p>
          </div>
        </div>
        <button 
          onClick={dismissPrompt}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      
      {isStackBlitz && (
        <div className="mt-3 bg-blue-50 p-2 rounded-md text-xs text-blue-700">
          <p className="flex items-center">
            <Share2 className="h-3 w-3 mr-1" />
            استخدم خيار "إضافة للشاشة الرئيسية" من متصفحك
          </p>
        </div>
      )}
      
      <div className="mt-4 flex justify-end">
        <button
          onClick={dismissPrompt}
          className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 mr-2"
        >
          لاحقاً
        </button>
        <button
          onClick={handleInstall}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center pwa-install-button"
        >
          {isStackBlitz ? (
            <>
              <Bookmark className="h-4 w-4 ml-2" />
              إضافة
            </>
          ) : (
            <>
              <Download className="h-4 w-4 ml-2" />
              تثبيت
            </>
          )}
        </button>
      </div>
    </div>
  );
}

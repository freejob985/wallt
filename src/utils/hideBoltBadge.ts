/**
 * Utility to hide the "Made in Bolt" badge that appears on the page
 */

export function hideBoltBadge() {
  // Function to hide the badge
  const hideBadge = () => {
    // Look for the badge by various selectors
    const selectors = [
      'div[style*="position: fixed"][style*="bottom: 1rem"][style*="right: 1rem"]',
      'div[style*="z-index: 2147483647"]',
      'div:has(span:contains("Made in Bolt"))',
      'div:has(svg) + span:contains("Made in Bolt")',
      'div.badge:has(span:contains("Made in Bolt"))'
    ];

    selectors.forEach(selector => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          // Check if this element contains "Made in Bolt" text
          if (element.textContent?.includes('Made in Bolt')) {
            (element as HTMLElement).style.display = 'none';
            (element as HTMLElement).style.visibility = 'hidden';
            (element as HTMLElement).style.opacity = '0';
            (element as HTMLElement).style.pointerEvents = 'none';
            (element as HTMLElement).style.position = 'absolute';
            (element as HTMLElement).style.left = '-9999px';
            (element as HTMLElement).style.top = '-9999px';
            console.log('Bolt badge hidden successfully');
          }
        });
      } catch (error) {
        // Ignore selector errors
      }
    });

    // Also look for elements with specific style attributes
    const allDivs = document.querySelectorAll('div');
    allDivs.forEach(div => {
      const style = div.getAttribute('style') || '';
      if (style.includes('position: fixed') && 
          style.includes('bottom: 1rem') && 
          style.includes('right: 1rem') &&
          div.textContent?.includes('Made in Bolt')) {
        (div as HTMLElement).style.display = 'none';
        (div as HTMLElement).style.visibility = 'hidden';
        (div as HTMLElement).style.opacity = '0';
        (div as HTMLElement).style.pointerEvents = 'none';
        (div as HTMLElement).style.position = 'absolute';
        (div as HTMLElement).style.left = '-9999px';
        (div as HTMLElement).style.top = '-9999px';
        console.log('Bolt badge hidden by style matching');
      }
    });
  };

  // Hide immediately
  hideBadge();

  // Set up periodic checking
  const interval = setInterval(() => {
    hideBadge();
  }, 1000); // Check every second

  // Also hide when new elements are added to the DOM
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element;
            if (element.textContent?.includes('Made in Bolt')) {
              (element as HTMLElement).style.display = 'none';
              (element as HTMLElement).style.visibility = 'hidden';
              (element as HTMLElement).style.opacity = '0';
              (element as HTMLElement).style.pointerEvents = 'none';
              (element as HTMLElement).style.position = 'absolute';
              (element as HTMLElement).style.left = '-9999px';
              (element as HTMLElement).style.top = '-9999px';
              console.log('Bolt badge hidden by mutation observer');
            }
          }
        });
      }
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Cleanup function
  return () => {
    clearInterval(interval);
    observer.disconnect();
  };
}

// Auto-hide when the script loads
if (typeof window !== 'undefined') {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hideBoltBadge);
  } else {
    hideBoltBadge();
  }
}

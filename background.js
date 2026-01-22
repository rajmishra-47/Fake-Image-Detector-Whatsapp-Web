// Background Service Worker
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'DETECTION_RESULT') {
    // Store detection result
    chrome.storage.local.get('detectionHistory', (data) => {
      const history = data.detectionHistory || [];
      history.unshift({
        ...request.result,
        timestamp: Date.now(),
        tabId: sender.tab.id,
        url: sender.url
      });
      
      // Keep only last 100 results
      history.splice(100);
      
      chrome.storage.local.set({ detectionHistory: history });
    });
  }

  if (request.type === 'SHOW_DETAILS') {
    // Open details in popup
    chrome.action.openPopup();
  }

  if (request.type === 'GET_HISTORY') {
    chrome.storage.local.get('detectionHistory', (data) => {
      sendResponse({ history: data.detectionHistory || [] });
    });
    return true; // Keep channel open for async response
  }
});

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ 
    detectionHistory: [],
    settings: {
      autoDetect: true,
      threshold: 45,
      showNotifications: true
    }
  });
});

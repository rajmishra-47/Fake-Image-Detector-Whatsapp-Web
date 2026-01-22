// Content script - runs on WhatsApp Web
let detector = null;
let detectionResults = new Map();

// Initialize detector
async function initDetector() {
  try {
    console.log('🚀 Starting detector initialization...');
    if (typeof AIDetector === 'function') {
      detector = new AIDetector();
      console.log('✅ Detector initialized:', typeof detector);
      setupMediaObserver();
    } else {
      console.error('❌ AIDetector is not available in content script context');
    }
  } catch (error) {
    console.error('❌ Error initializing detector:', error);
  }
}

// Setup observer for media elements
function setupMediaObserver() {
  console.log('✅ Setting up media observer');
  
  // Watch for new images in WhatsApp
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          // Look for image elements
          const images = node.querySelectorAll ? node.querySelectorAll('img') : [];
          
          if (node.tagName === 'IMG') {
            processImage(node);
          }
          
          images.forEach(img => processImage(img));
        }
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Process existing images
  console.log('📸 Processing existing images...');
  const existingImages = document.querySelectorAll('img');
  console.log(`Found ${existingImages.length} existing images`);
  existingImages.forEach(img => processImage(img));
  
  // Recheck every 2 seconds for new images
  setInterval(() => {
    document.querySelectorAll('img:not([data-ai-checked])').forEach(img => processImage(img));
  }, 2000);
}

// Process individual image
async function processImage(imgElement) {
  try {
    // Skip if already processed
    if (imgElement.dataset.aiChecked === 'true') return;
    imgElement.dataset.aiChecked = 'true';

    // Check if detector is ready
    if (!detector) {
      console.log('⏳ Detector not ready yet, skipping image');
      return;
    }

    // Only process images in WhatsApp chat/media areas
    if (!isWhatsAppMediaImage(imgElement)) return;

    console.log('🔍 Processing image:', imgElement.src?.substring(0, 50));

    // Get image data
    const imageBlob = await getImageBlob(imgElement);
    if (!imageBlob) {
      console.log('⚠️ Could not get image blob');
      return;
    }

    console.log('📊 Running detection...');
    // Run detection
    const result = await detector.detect(imageBlob);
    console.log('✅ Detection complete:', result.confidence, '%');
    detectionResults.set(imgElement.src, result);

    // Add visual indicator
    addDetectionIndicator(imgElement, result);

    // Send result to popup
    chrome.runtime.sendMessage({
      type: 'DETECTION_RESULT',
      result: {
        url: imgElement.src,
        isAI: result.isAI,
        confidence: result.confidence,
        reasons: result.reasons
      }
    }).catch(err => console.log('Message sent to popup'));

  } catch (error) {
    console.error('❌ Error processing image:', error);
  }
}

// Check if image is from WhatsApp media
function isWhatsAppMediaImage(imgElement) {
  // Accept any img in WhatsApp that's not a tiny icon
  if (imgElement.width < 50 && imgElement.height < 50) return false;
  if (!imgElement.src || imgElement.src.length < 10) return false;
  return true;
}

// Get image blob from various sources
async function getImageBlob(imgElement) {
  try {
    // Try canvas method first (more reliable)
    if (imgElement.complete && imgElement.naturalHeight > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = imgElement.naturalWidth;
      canvas.height = imgElement.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgElement, 0, 0);

      return new Promise(resolve => {
        canvas.toBlob(resolve, 'image/jpeg', 0.9);
      });
    }

    // Fallback: try to get from src
    const src = imgElement.src || imgElement.srcset;
    if (!src) return null;

    try {
      const response = await fetch(src);
      if (response.ok) {
        return await response.blob();
      }
    } catch (e) {
      console.log('Fetch failed, trying canvas method...');
    }

    return null;

  } catch (error) {
    console.error('❌ Error getting image blob:', error);
    return null;
  }
}

// Add visual indicator to image
function addDetectionIndicator(imgElement, result) {
  try {
    // Try to find a good container
    let container = imgElement.closest('[role="img"]') || imgElement.closest('.msg-container') || imgElement.parentElement;
    if (!container) container = imgElement.parentElement;

    // Create badge
    const badge = document.createElement('div');
    badge.className = 'ai-detection-badge';
    badge.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: bold;
      z-index: 10000;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      ${result.isAI ? 
        'background: #ff6b6b; color: white;' : 
        'background: #51cf66; color: white;'}
    `;
    
    badge.textContent = result.isAI 
      ? `⚠️ AI (${result.confidence}%)` 
      : `✓ Real (${100 - result.confidence}%)`;

    badge.title = result.reasons.join('\n') || 'No AI indicators detected';

    badge.onclick = () => {
      chrome.runtime.sendMessage({
        type: 'SHOW_DETAILS',
        result
      }).catch(() => {});
    };

    // Ensure container is positioned
    const position = window.getComputedStyle(container).position;
    if (position === 'static') {
      container.style.position = 'relative';
    }

    // Remove old badge if exists
    const oldBadge = container.querySelector('.ai-detection-badge');
    if (oldBadge) oldBadge.remove();

    container.appendChild(badge);
    console.log('✅ Badge added to image');
  } catch (error) {
    console.error('❌ Error adding badge:', error);
  }
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_RESULTS') {
    sendResponse({
      results: Array.from(detectionResults.entries()).map(([url, result]) => ({
        url,
        ...result
      }))
    });
  } else if (request.type === 'SCAN_NOW') {
    document.querySelectorAll('img').forEach(img => {
      if (!img.dataset.aiChecked) {
        processImage(img);
      }
    });
    sendResponse({ success: true });
  } else if (request.type === 'CLEAR_RESULTS') {
    detectionResults.clear();
    document.querySelectorAll('.ai-detection-badge').forEach(badge => badge.remove());
    sendResponse({ success: true });
  }
});

// Initialize when DOM is ready
console.log('🚀 Content script loaded on WhatsApp Web');

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('📖 DOM ready, initializing detector...');
    setTimeout(initDetector, 500);
  });
} else {
  console.log('✅ DOM already loaded, initializing detector...');
  setTimeout(initDetector, 500);
}

// Also try to init after a delay in case DOM isn't ready
setTimeout(() => {
  if (!detector) {
    console.log('⏱️ Retrying detector initialization...');
    initDetector();
  }
}, 2000);

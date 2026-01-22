// Popup script
let allResults = [];

document.addEventListener('DOMContentLoaded', () => {
  loadResults();
  
  document.getElementById('scanBtn').addEventListener('click', scanNow);
  document.getElementById('clearBtn').addEventListener('click', clearResults);
});

// Load and display results from content script
async function loadResults() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];

    chrome.tabs.sendMessage(activeTab.id, { type: 'GET_RESULTS' }, (response) => {
      if (response && response.results) {
        displayResults(response.results);
      } else {
        showNoResults();
      }
    });

    // Also load from storage history
    chrome.storage.local.get('detectionHistory', (data) => {
      if (data.detectionHistory && data.detectionHistory.length > 0) {
        const recentResults = data.detectionHistory.slice(0, 10);
        updateStats(recentResults);
      }
    });

  } catch (error) {
    console.error('Error loading results:', error);
    showNoResults();
  }
}

// Display results
function displayResults(results) {
  if (!results || results.length === 0) {
    showNoResults();
    return;
  }

  const resultsList = document.getElementById('resultsList');
  resultsList.innerHTML = '';

  results.forEach((result, index) => {
    const item = createResultItem(result, index);
    resultsList.appendChild(item);
  });

  updateStats(results);
}

// Create result item element
function createResultItem(result, index) {
  const item = document.createElement('div');
  item.className = `result-item ${result.isAI ? 'ai' : 'real'}`;

  const confidencePercent = result.isAI 
    ? result.confidence 
    : (100 - result.confidence);

  const reasonsHTML = (result.reasons || [])
    .map(reason => `<div class="reason">• ${reason}</div>`)
    .join('');

  item.innerHTML = `
    <div class="result-header">
      <div class="result-title">Photo ${index + 1}</div>
      <span class="result-badge ${result.isAI ? 'ai' : 'real'}">
        ${result.isAI ? '⚠️ AI Generated' : '✓ Real'}
      </span>
    </div>
    
    <div class="confidence">
      Confidence: <strong>${confidencePercent.toFixed(0)}%</strong>
    </div>
    
    <div class="progress-bar">
      <div class="progress-fill ${result.isAI ? 'ai' : 'real'}" 
           style="width: ${confidencePercent}%"></div>
    </div>
    
    ${result.reasons && result.reasons.length > 0 ? `
      <div class="reasons">
        ${reasonsHTML}
      </div>
    ` : `<div class="reasons">No specific indicators found</div>`}
  `;

  item.addEventListener('click', () => {
    showDetails(result);
  });

  return item;
}

// Show detailed analysis
function showDetails(result) {
  const details = `
📊 AI Detection Analysis
━━━━━━━━━━━━━━━━━━━━━━━━

Status: ${result.isAI ? '⚠️ AI Generated' : '✓ Real Photo'}
Confidence: ${result.isAI ? result.confidence : (100 - result.confidence)}%

Detected Issues:
${result.reasons && result.reasons.length > 0 
  ? result.reasons.map(r => `• ${r}`).join('\n')
  : '• No AI indicators detected'}

Metadata:
${result.metadata ? `
• File Size: ${result.metadata.fileSize} bytes
• EXIF Data: ${result.metadata.exifData?.hasEXIF ? '✓ Present' : '✗ Missing'}
• Entropy: ${result.metadata.entropyAnalysis?.entropy?.toFixed(2)}
• Format: ${result.metadata.mimeType}
` : ''}
  `;

  alert(details);
}

// Update statistics
function updateStats(results) {
  const total = results.length;
  const aiCount = results.filter(r => r.isAI).length;

  document.getElementById('totalScanned').textContent = total;
  document.getElementById('aiDetected').textContent = aiCount;
}

// Scan for images now
function scanNow() {
  const btn = document.getElementById('scanBtn');
  const originalText = btn.textContent;
  btn.textContent = 'Scanning...';
  btn.disabled = true;

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'SCAN_NOW' }, () => {
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
        loadResults();
      }, 2000);
    });
  });
}

// Clear results
function clearResults() {
  if (confirm('Clear all detection results?')) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'CLEAR_RESULTS' }, () => {
        document.getElementById('resultsList').innerHTML = '';
        document.getElementById('totalScanned').textContent = '0';
        document.getElementById('aiDetected').textContent = '0';
        showNoResults();
      });
    });
  }
}

// Show no results message
function showNoResults() {
  const resultsList = document.getElementById('resultsList');
  resultsList.innerHTML = `
    <div class="no-results">
      📸 No images detected yet
      <br><br>
      Open a WhatsApp chat with media and the extension will automatically analyze photos.
    </div>
  `;
}

// Auto-refresh results every 2 seconds
setInterval(() => {
  loadResults();
}, 2000);

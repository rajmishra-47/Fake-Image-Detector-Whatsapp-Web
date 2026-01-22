# AI Media Detector - Installation & Testing Guide

## 📋 Prerequisites

- Google Chrome or Chromium-based browser (Edge, Brave, Opera)
- WhatsApp Web account (https://web.whatsapp.com)
- Developer mode enabled in Chrome

## 🚀 Installation Steps

### Step 1: Locate the Extension Folder
The extension is located at: `/Users/rajmishra/Desktop/gate/aa`

### Step 2: Open Chrome Extensions Page
1. Open Google Chrome
2. Type `chrome://extensions/` in the address bar
3. Press Enter

### Step 3: Enable Developer Mode
- Toggle "Developer mode" in the top-right corner
- You should see new buttons: "Load unpacked", "Pack extension", etc.

### Step 4: Load the Extension
1. Click "Load unpacked"
2. Navigate to `/Users/rajmishra/Desktop/gate/aa`
3. Select the folder
4. Click "Open" or "Select Folder"

### Step 5: Verify Installation
- You should see "AI Media Detector" in your extensions list
- A purple icon should appear in your Chrome toolbar
- The extension status should show "Enabled"

## 🧪 Testing the Extension

### Method 1: WhatsApp Web Testing

1. **Open WhatsApp Web**
   - Go to https://web.whatsapp.com
   - Scan the QR code to connect your phone
   - Wait for chats to load

2. **Navigate to a Chat with Photos**
   - Open a conversation that contains media
   - Scroll through to see images

3. **Observe Detection**
   - Look for colored badges on photos
   - Red badge = AI-generated
   - Green badge = Real photo
   - Badge shows confidence percentage

4. **Click for Details**
   - Click any badge to see detailed analysis
   - Reasons for AI/Real detection will be shown
   - Confidence score visible

5. **Open Popup**
   - Click the extension icon in toolbar
   - View statistics and detection history
   - See all analyzed images with scores

### Method 2: Manual Testing with Local Images

1. **Create Test Images**
   - Use an AI image generator (DALL-E, Stable Diffusion)
   - Download real photos from camera
   - Save to your Downloads folder

2. **Upload to WhatsApp**
   - Send test images in WhatsApp Web chat
   - Extension will analyze them
   - Check detection accuracy

### Method 3: Console Testing (Advanced)

1. **Open Chrome DevTools**
   - Press Ctrl+Shift+I (Windows) or Cmd+Shift+I (Mac)
   - Go to Console tab

2. **Test Detection Directly**
   ```javascript
   // Load an image and test
   const imgUrl = 'https://example.com/image.jpg';
   const response = await fetch(imgUrl);
   const blob = await response.blob();
   
   // Use detector
   const detector = new AIDetector();
   const result = await detector.detect(blob);
   console.log(result);
   ```

## 🔍 What to Expect

### When Testing AI-Generated Images:
- ⚠️ Red badge appears
- Confidence: 60-95%
- Reasons might include:
  - "No EXIF data found"
  - "Found stable diffusion signature"
  - "Unusual entropy pattern"
  - "Missing camera Make/Model"

### When Testing Real Photos:
- ✓ Green badge appears
- Confidence: 5-40%
- Reasons might include:
  - "No specific indicators detected"
  - Or minimal issues identified

## ⚙️ Configuration & Customization

### Adjust Detection Sensitivity

Edit `/Users/rajmishra/Desktop/gate/aa/config.js`:

```javascript
// More strict detection (lower threshold)
DETECTION: {
  CONFIDENCE_THRESHOLD: 30  // Default: 45
}

// Less strict detection (higher threshold)
DETECTION: {
  CONFIDENCE_THRESHOLD: 60  // Default: 45
}
```

### Enable Debug Logging

In `config.js`:
```javascript
DEBUG: true  // Set to true for detailed logs
```

Then check Console in DevTools (Cmd+Shift+I / Ctrl+Shift+I)

## 🐛 Troubleshooting

### Issue: Extension not loading images

**Solution:**
1. Check if you're on https://web.whatsapp.com
2. Verify content script is injected (check in DevTools Sources tab)
3. Reload page (Cmd+R or Ctrl+R)
4. Check Console for errors (Cmd+Shift+I)

### Issue: "Unusual image format" errors

**Solution:**
- Extension currently supports JPEG and PNG
- WebP support will be added in future versions
- Convert images to JPEG/PNG if needed

### Issue: All images show green (real)

**Solution:**
- This is actually normal for real photos
- AI images from some newer models might bypass detection
- Try with known AI-generated images
- Enable debug mode to see scoring details

### Issue: Extension permissions error

**Solution:**
1. Go to `chrome://extensions`
2. Find "AI Media Detector"
3. Click Details
4. Check "Allow access to file URLs" if needed
5. Ensure host permission for web.whatsapp.com is granted

### Issue: Popup shows "No images detected"

**Solution:**
1. Make sure you're viewing images in WhatsApp Web
2. Let page fully load
3. Images need to be in the DOM (visible)
4. Extension processes images as they appear
5. Try clicking "Scan Now" button in popup

## 📊 Understanding Results

### Confidence Score
- Shows likelihood the image is AI-generated
- 0% = Definitely real
- 100% = Definitely AI

### Detection Reasons
- Multiple factors combine for final verdict
- More reasons = More confident
- Each reason adds to overall score

### Metadata Indicators
- EXIF Data: Real photos have camera metadata
- Entropy: AI images often have unusual randomness
- File Markers: JPEG/PNG structure analyzed
- Signatures: Known tool fingerprints detected

## 📈 Performance

- Detection time: 100-500ms per image
- Processes images automatically
- History limited to 100 most recent
- No impact on WhatsApp Web performance

## 🔐 Privacy & Security

- ✅ All processing done locally
- ✅ No data sent to servers
- ✅ No external API calls
- ✅ History stored in Chrome storage only
- ✅ Can clear all data anytime

## 📝 Logs & Debugging

View extension logs:
1. Open DevTools on WhatsApp page (Cmd+Shift+I)
2. Check Console tab for messages
3. Look for "AI Detection" prefixed messages
4. Check for any errors in red

Check extension errors:
1. Go to `chrome://extensions`
2. Click Details on extension
3. Scroll to find error messages

## 🎓 Educational Testing

Try these scenarios:

1. **DALL-E Images**: High detection rate
2. **Stable Diffusion**: Usually detected
3. **Midjourney**: Often detected
4. **Highly Compressed Real Photos**: May trigger false positive
5. **Professional Photos**: Usually detected as real

## 📞 Getting Help

If extension isn't working:
1. Check Chrome version (should be recent)
2. Verify WhatsApp Web is accessible
3. Try reloading extension
4. Clear browser cache
5. Reinstall extension if needed

To reinstall:
1. Go to `chrome://extensions`
2. Remove the extension
3. Follow installation steps again

## ✨ Next Steps

After installation:
1. Test with known AI images
2. Adjust sensitivity in config if needed
3. Monitor detection accuracy
4. Report any issues or false positives
5. Keep Chrome updated

Enjoy detecting AI-generated media! 🚀

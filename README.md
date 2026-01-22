# AI Media Detector - WhatsApp Web Extension

A Chrome extension that detects AI-generated photos in WhatsApp Web by analyzing image metadata and file characteristics.

## Features

✅ **Automatic Detection** - Scans images automatically as you browse WhatsApp Web
✅ **Metadata Analysis** - Examines EXIF data, PNG chunks, JPEG markers
✅ **AI Signature Detection** - Identifies common AI generation tool signatures (Stable Diffusion, DALL-E, Midjourney, etc.)
✅ **Entropy Analysis** - Analyzes pixel randomness patterns
✅ **Visual Indicators** - Shows colored badges on images (Red=AI, Green=Real)
✅ **Detailed Reports** - View confidence scores and detection reasons
✅ **History Tracking** - Keeps record of analyzed images

## How It Works

The extension uses multiple detection techniques:

1. **EXIF Data Analysis**
   - Checks for presence of camera metadata
   - Verifies camera Make/Model information
   - Analyzes DateTime stamps

2. **File Structure Analysis**
   - Scans JPEG APP markers
   - Extracts PNG metadata chunks
   - Detects tool signatures in metadata

3. **Entropy Analysis**
   - Calculates Shannon entropy of image data
   - Detects unusual randomness patterns
   - AI images often have abnormal entropy

4. **Signature Detection**
   - Scans for known AI tool fingerprints:
     - Stable Diffusion markers
     - DALL-E signatures
     - Midjourney indicators
     - Deep Dream artifacts
   - Checks for programming tool remnants

5. **Pattern Recognition**
   - File size anomalies
   - Missing standard metadata
   - Unusual marker structures

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked"
5. Select the extension folder
6. Visit WhatsApp Web and start analyzing images!

## Usage

1. Go to https://web.whatsapp.com
2. Open a chat with photos
3. Extension automatically analyzes images as they load
4. Look for red/green badges on images:
   - 🔴 Red badge = Likely AI-generated
   - 🟢 Green badge = Likely real photo
5. Click badge for detailed analysis

## Detection Confidence

- **0-45%**: Real photo (low AI likelihood)
- **45-75%**: Possibly AI (moderate suspicion)
- **75-100%**: Likely AI-generated (high confidence)

## Supported Formats

Currently supported:
- **JPEG** (.jpg, .jpeg)
- **PNG** (.png)

Future versions will support:
- WebP
- GIF
- Video frames

## Technical Details

### Detection Scoring System
- Missing EXIF data: +15 points
- Missing camera info: +10 points
- AI tool signature found: +25 points each
- Unusual entropy: +20 points
- PNG missing metadata: +10 points
- Small file size: +5 points
- Missing JPEG markers: +8 points

**Threshold**: 45+ points = AI-generated

### File Structure

```
ai-media-detector/
├── manifest.json       - Extension configuration
├── content.js          - WhatsApp Web integration
├── background.js       - Service worker & storage
├── popup.html          - UI interface
├── popup.js            - Popup logic
├── ai-detector.js      - Core detection algorithm
└── README.md           - Documentation
```

## Limitations

- Requires WhatsApp Web (web.whatsapp.com)
- Only analyzes photos currently (not videos)
- Requires image to be fully loaded
- Some AI-generated images with carefully crafted metadata may bypass detection
- Real photos that are heavily compressed might trigger false positives

## Accuracy

The extension uses a multi-factor approach but is not 100% accurate. It should be used as a helpful tool, not definitive proof. Accuracy improves with:
- Better metadata availability
- Consistent AI tool fingerprints
- Multiple detection factors confirming suspicion

## Privacy

- All analysis is done locally on your machine
- No data is sent to external servers
- Detection history is stored locally in Chrome storage
- Clear data anytime using the "Clear" button

## Permissions Required

- `activeTab` - Access current tab
- `scripting` - Inject detection script
- `storage` - Store detection history
- `host_permissions` - Access WhatsApp Web

## Future Enhancements

- [ ] Video frame analysis
- [ ] WebP format support
- [ ] Advanced ML-based detection
- [ ] Browser history integration
- [ ] Batch analysis tool
- [ ] Export detection reports
- [ ] Settings customization
- [ ] False positive learning

## Contributing

Found a bug? Have a suggestion? Feel free to report issues!

## License

This extension is provided as-is for educational and detection purposes.

## Disclaimer

This extension makes best-effort attempts to detect AI-generated media but is not 100% accurate. Use as a supplementary tool alongside human judgment. Some real images may be flagged, and some AI images may pass detection depending on their generation method and post-processing.

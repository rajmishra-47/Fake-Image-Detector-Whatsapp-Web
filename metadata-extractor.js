/**
 * Advanced Metadata Extraction Utilities
 * Provides deeper analysis of image metadata
 */

class MetadataExtractor {
  /**
   * Extract all available metadata from image
   */
  static async extractAll(blob) {
    return {
      basic: await this.getBasicInfo(blob),
      exif: await this.getExifInfo(blob),
      file: await this.getFileStructure(blob),
      ai: await this.getAIIndicators(blob),
      patterns: await this.analyzePatterns(blob)
    };
  }

  /**
   * Get basic image information
   */
  static async getBasicInfo(blob) {
    return {
      mimeType: blob.type,
      size: blob.size,
      sizeKB: (blob.size / 1024).toFixed(2),
      lastModified: new Date(blob.lastModified).toISOString(),
      type: blob.type.split('/')[1]
    };
  }

  /**
   * Extract EXIF information
   */
  static async getExifInfo(blob) {
    try {
      // Try using exif-js library if available
      if (typeof EXIF !== 'undefined') {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = function() {
            const exifData = EXIF.getAllTags(img);
            resolve(exifData || {});
          };
          img.src = URL.createObjectURL(blob);
        });
      }
    } catch (error) {
      console.log('EXIF library not available, using manual extraction');
    }

    // Fallback to manual extraction
    const buffer = await blob.arrayBuffer();
    const view = new Uint8Array(buffer);
    return this.parseExifManual(view);
  }

  /**
   * Manual EXIF parsing
   */
  static parseExifManual(data) {
    const exif = {
      present: false,
      tags: {}
    };

    // Find EXIF marker (FFE1)
    for (let i = 0; i < data.length - 8; i++) {
      if (data[i] === 0xFF && data[i + 1] === 0xE1) {
        exif.present = true;
        const length = (data[i + 2] << 8) | data[i + 3];
        
        // Extract some key EXIF values if present
        const exifSection = data.slice(i + 4, i + 2 + length);
        
        // Look for datetime
        const dateMatch = String.fromCharCode(...exifSection).match(/\d{4}:\d{2}:\d{2}/);
        if (dateMatch) {
          exif.tags.DateTime = dateMatch[0];
        }
        
        break;
      }
    }

    return exif;
  }

  /**
   * Analyze file structure
   */
  static async getFileStructure(blob) {
    const buffer = await blob.arrayBuffer();
    const view = new Uint8Array(buffer);
    const structure = {};

    // Check file magic numbers
    if (view[0] === 0xFF && view[1] === 0xD8) {
      structure.format = 'JPEG';
      structure.markers = this.extractJPEGMarkers(view);
    } else if (view[0] === 0x89 && view[1] === 0x50 && view[2] === 0x4E && view[3] === 0x47) {
      structure.format = 'PNG';
      structure.chunks = this.extractPNGChunks(view);
    } else if (view[0] === 0x47 && view[1] === 0x49 && view[2] === 0x46) {
      structure.format = 'GIF';
    } else if (view[0] === 0x52 && view[1] === 0x49 && view[2] === 0x46 && view[3] === 0x46) {
      structure.format = 'WebP';
    }

    return structure;
  }

  /**
   * Extract JPEG markers
   */
  static extractJPEGMarkers(data) {
    const markers = [];
    let pos = 2;

    while (pos < data.length - 2) {
      if (data[pos] === 0xFF) {
        const marker = (data[pos] << 8) | data[pos + 1];
        const markerName = this.getJPEGMarkerName(marker);
        
        if (marker >= 0xFFD0 && marker <= 0xFFD9) {
          // SOI, SOF, SOS, EOI etc
          markers.push(markerName);
        } else if (marker >= 0xFFE0 && marker <= 0xFFEF) {
          // APP markers
          const length = (data[pos + 2] << 8) | data[pos + 3];
          const appData = String.fromCharCode(...data.slice(pos + 4, pos + 4 + Math.min(50, length)));
          markers.push(`${markerName}: ${appData}`);
          pos += length + 2;
          continue;
        }
      }
      pos += 2;
    }

    return markers;
  }

  /**
   * Get JPEG marker names
   */
  static getJPEGMarkerName(marker) {
    const names = {
      0xFFD8: 'SOI', 0xFFD9: 'EOI', 0xFFDA: 'SOS', 0xFFDB: 'DQT',
      0xFFC0: 'SOF0', 0xFFC1: 'SOF1', 0xFFC2: 'SOF2', 0xFFC3: 'SOF3',
      0xFFE0: 'APP0', 0xFFE1: 'APP1', 0xFFE2: 'APP2', 0xFFE8: 'APP8'
    };
    return names[marker] || `0x${marker.toString(16).toUpperCase()}`;
  }

  /**
   * Extract PNG chunks
   */
  static extractPNGChunks(data) {
    const chunks = [];
    let pos = 8; // Skip PNG signature

    while (pos < data.length - 8) {
      const length = (data[pos] << 24) | (data[pos + 1] << 16) | 
                     (data[pos + 2] << 8) | data[pos + 3];
      const type = String.fromCharCode(data[pos + 4], data[pos + 5], 
                                       data[pos + 6], data[pos + 7]);
      
      chunks.push({
        type,
        length,
        critical: (data[pos + 4] & 0x20) === 0
      });

      pos += 12 + length;
    }

    return chunks;
  }

  /**
   * Detect AI indicators
   */
  static async getAIIndicators(blob) {
    const indicators = {
      suspiciousTools: [],
      metadataFlags: [],
      riskScore: 0
    };

    try {
      const buffer = await blob.arrayBuffer();
      const text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
      
      // Check for common AI tools
      const aiPatterns = {
        'Stable Diffusion': /stable.?diffusion|sd.?webui|euler|ddim/i,
        'DALL-E': /dall-e|dalle|openai/i,
        'Midjourney': /midjourney|mjc|niji/i,
        'Deep Dream': /deepdream|google.?inception/i,
        'Artbreeder': /artbreeder|morphing/i
      };

      for (const [tool, pattern] of Object.entries(aiPatterns)) {
        if (pattern.test(text)) {
          indicators.suspiciousTools.push(tool);
          indicators.riskScore += 20;
        }
      }

      // Check metadata patterns
      if (!/Camera|iPhone|Samsung|Canon|Nikon/i.test(text)) {
        indicators.metadataFlags.push('No camera signature');
      }

      if (/Python|PIL|OpenCV|numpy/i.test(text)) {
        indicators.metadataFlags.push('Python tool signature');
        indicators.riskScore += 15;
      }

    } catch (error) {
      console.error('Error extracting AI indicators:', error);
    }

    return indicators;
  }

  /**
   * Analyze pixel patterns
   */
  static async analyzePatterns(blob) {
    const patterns = {
      colorDepth: null,
      hasTransparency: false,
      compressionRatio: null,
      analysis: []
    };

    try {
      const buffer = await blob.arrayBuffer();
      const view = new Uint8Array(buffer);
      
      // Check for PNG transparency
      if (view[0] === 0x89 && view[1] === 0x50) {
        const pngText = String.fromCharCode(...view);
        if (pngText.includes('tRNS')) {
          patterns.hasTransparency = true;
        }
      }

      // Estimate compression ratio
      // Real photos: typically 8-15:1, AI: highly variable
      patterns.compressionRatio = this.estimateCompressionRatio(blob.size);

    } catch (error) {
      console.error('Error analyzing patterns:', error);
    }

    return patterns;
  }

  /**
   * Estimate compression ratio
   */
  static estimateCompressionRatio(fileSize) {
    // Assuming ~6 megapixels uncompressed (24 bits)
    const uncompressedSize = 6000000 * 3; // 18MB
    return (uncompressedSize / fileSize).toFixed(1);
  }

  /**
   * Generate detailed report
   */
  static async generateReport(blob) {
    const metadata = await this.extractAll(blob);
    
    let report = `
╔════════════════════════════════════════╗
║   AI MEDIA DETECTION - DETAILED REPORT ║
╚════════════════════════════════════════╝

📋 BASIC INFORMATION
────────────────────
Type: ${metadata.basic.type.toUpperCase()}
Size: ${metadata.basic.sizeKB} KB
Modified: ${metadata.basic.lastModified}

📊 FILE STRUCTURE
────────────────
Format: ${metadata.file.format || 'Unknown'}
${metadata.file.markers ? `Markers: ${metadata.file.markers.join(', ')}` : ''}

🏷️  METADATA
────────────
EXIF Present: ${metadata.exif.present ? '✓ Yes' : '✗ No'}
${Object.entries(metadata.exif.tags || {})
  .map(([k, v]) => `${k}: ${v}`)
  .join('\n')}

⚠️  AI INDICATORS
────────────────
Suspicious Tools: ${metadata.ai.suspiciousTools.join(', ') || 'None'}
Metadata Flags: ${metadata.ai.metadataFlags.join(', ') || 'None'}
Risk Score: ${metadata.ai.riskScore}/100

🎨 PATTERN ANALYSIS
────────────────
Compression Ratio: ${metadata.patterns.compressionRatio}:1
Has Transparency: ${metadata.patterns.hasTransparency ? 'Yes' : 'No'}

    `;

    return report;
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MetadataExtractor;
}

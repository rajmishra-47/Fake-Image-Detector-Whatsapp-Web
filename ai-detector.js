// AI Detection Library
class AIDetector {
  constructor() {
    this.knownAISignatures = {
      stableDiffusion: ['Stable Diffusion', 'sd', 'euler', 'ddim', 'pndm'],
      dall_e: ['DALL-E', 'dalle', 'openai'],
      midjourney: ['Midjourney', 'mjc', 'niji'],
      deepdream: ['deepdream', 'google', 'inception'],
      artbreeder: ['artbreeder', 'morphing']
    };

    this.suspiciousPatterns = [
      /unbalanced|asymmetr|glitch|artifact|weird|strange/i,
      /extra (finger|arm|leg|hand)/i,
      /malformed|deformed|distorted/i
    ];
  }

  /**
   * Extract metadata from image blob
   */
  async extractMetadata(blob) {
    try {
      // Convert blob to ArrayBuffer
      const arrayBuffer = await blob.arrayBuffer();
      const view = new Uint8Array(arrayBuffer);
      
      // Extract basic file properties
      const metadata = {
        fileSize: blob.size,
        mimeType: blob.type,
        lastModified: blob.lastModified,
        exifData: await this.extractEXIF(view),
        pngMetadata: await this.extractPNGMetadata(view),
        jpegMarkers: this.extractJPEGMarkers(view),
        entropyAnalysis: this.analyzeEntropy(view),
        isAI: false,
        confidence: 0,
        reasons: []
      };

      return metadata;
    } catch (error) {
      console.error('Error extracting metadata:', error);
      return null;
    }
  }

  /**
   * Extract EXIF data from JPEG
   */
  async extractEXIF(data) {
    const exif = {};
    
    // Look for EXIF marker (FFE1)
    let pos = 2; // Skip SOI marker
    while (pos < data.length - 8) {
      const marker = (data[pos] << 8) | data[pos + 1];
      
      if (marker === 0xFFE1) { // APP1 (EXIF)
        const length = (data[pos + 2] << 8) | data[pos + 3];
        const exifData = data.slice(pos + 4, pos + 2 + length);
        
        // Extract basic EXIF tags
        exif.hasEXIF = true;
        exif.size = length;
        
        // Look for common camera tags
        const tags = this.parseExifTags(exifData);
        exif.tags = tags;
        
        return exif;
      }
      
      const length = (data[pos + 2] << 8) | data[pos + 3];
      pos += 2 + length;
    }
    
    exif.hasEXIF = false;
    return exif;
  }

  /**
   * Parse EXIF tags
   */
  parseExifTags(exifData) {
    const tags = {};
    let pos = 6; // Skip EXIF header "Exif\0\0"
    
    // Skip TIFF header
    const littleEndian = exifData[pos] === 0x49;
    pos += 8;
    
    // Get number of directory entries
    const numEntries = littleEndian 
      ? (exifData[pos + 1] << 8) | exifData[pos]
      : (exifData[pos] << 8) | exifData[pos + 1];
    
    pos += 2;
    
    // Parse some common tags
    for (let i = 0; i < Math.min(numEntries, 50); i++) {
      if (pos + 12 > exifData.length) break;
      
      const tag = littleEndian 
        ? (exifData[pos + 1] << 8) | exifData[pos]
        : (exifData[pos] << 8) | exifData[pos + 1];
      
      pos += 12;
      
      // Tag IDs for camera info
      const tagNames = {
        0x010F: 'Make',
        0x0110: 'Model',
        0x011A: 'XResolution',
        0x011B: 'YResolution',
        0x0132: 'DateTime',
        0x9003: 'DateTimeOriginal',
        0x927C: 'MakerNote'
      };
      
      if (tagNames[tag]) {
        tags[tagNames[tag]] = true;
      }
    }
    
    return tags;
  }

  /**
   * Extract PNG metadata chunks
   */
  async extractPNGMetadata(data) {
    const png = { isPNG: false };
    
    // Check PNG signature
    if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47) {
      png.isPNG = true;
      png.chunks = [];
      
      let pos = 8; // Skip PNG signature and IHDR
      while (pos < data.length - 8) {
        const length = (data[pos] << 24) | (data[pos + 1] << 16) | 
                      (data[pos + 2] << 8) | data[pos + 3];
        const type = String.fromCharCode(data[pos + 4], data[pos + 5], 
                                        data[pos + 6], data[pos + 7]);
        
        png.chunks.push({ type, length });
        
        // Look for suspicious chunks with AI tool markers
        if (type === 'tEXt' || type === 'zTXt') {
          const chunkData = data.slice(pos + 8, pos + 8 + length);
          const text = new TextDecoder('utf-8', { fatal: false }).decode(chunkData);
          if (text) {
            png.metadata = text;
          }
        }
        
        pos += 12 + length;
      }
    }
    
    return png;
  }

  /**
   * Extract JPEG markers and identify tool
   */
  extractJPEGMarkers(data) {
    const markers = {};
    
    // Check JPEG SOI
    if (data[0] === 0xFF && data[1] === 0xD8) {
      markers.isJPEG = true;
      markers.appMarkers = [];
      
      let pos = 2;
      while (pos < data.length - 8) {
        const byte1 = data[pos];
        const byte2 = data[pos + 1];
        
        if (byte1 === 0xFF) {
          const marker = (byte1 << 8) | byte2;
          
          // APP markers (FFE0-FFEF)
          if (marker >= 0xFFE0 && marker <= 0xFFEF) {
            const length = (data[pos + 2] << 8) | data[pos + 3];
            const appData = data.slice(pos + 4, pos + 2 + length);
            const text = new TextDecoder('utf-8', { fatal: false }).decode(appData);
            
            markers.appMarkers.push({
              type: `APP${marker - 0xFFE0}`,
              data: text
            });
          }
          
          // EOI marker
          if (marker === 0xFFD9) break;
        }
        
        pos += 2;
      }
    } else {
      markers.isJPEG = false;
    }
    
    return markers;
  }

  /**
   * Analyze image entropy (randomness)
   */
  analyzeEntropy(data) {
    const analysis = {
      entropy: 0,
      suspiciousLevels: []
    };
    
    // Sample data for entropy analysis
    const sampleSize = Math.min(10000, data.length);
    const sample = data.slice(0, sampleSize);
    
    // Calculate byte frequency
    const frequencies = {};
    for (let i = 0; i < sample.length; i++) {
      const byte = sample[i];
      frequencies[byte] = (frequencies[byte] || 0) + 1;
    }
    
    // Calculate Shannon entropy
    let entropy = 0;
    for (const freq of Object.values(frequencies)) {
      const p = freq / sampleSize;
      if (p > 0) {
        entropy -= p * Math.log2(p);
      }
    }
    
    analysis.entropy = entropy;
    
    // AI-generated images often have unusual entropy patterns
    if (entropy < 3 || entropy > 7.8) {
      analysis.suspiciousLevels.push('unusual_entropy');
    }
    
    return analysis;
  }

  /**
   * Main detection algorithm
   */
  async detect(blob) {
    const metadata = await this.extractMetadata(blob);
    if (!metadata) return { isAI: false, confidence: 0, reasons: [] };
    
    let aiScore = 0;
    const reasons = [];
    
    // Check 1: Missing or minimal EXIF data
    if (!metadata.exifData.hasEXIF) {
      aiScore += 15;
      reasons.push('No EXIF data found');
    } else if (!metadata.exifData.tags.Make && !metadata.exifData.tags.Model) {
      aiScore += 10;
      reasons.push('Missing camera Make/Model');
    }
    
    // Check 2: Scan for AI tool signatures in metadata
    for (const [toolName, signatures] of Object.entries(this.knownAISignatures)) {
      const allMetadata = JSON.stringify(metadata).toLowerCase();
      for (const sig of signatures) {
        if (allMetadata.includes(sig.toLowerCase())) {
          aiScore += 25;
          reasons.push(`Found ${toolName} signature: ${sig}`);
        }
      }
    }
    
    // Check 3: Entropy analysis
    const entropy = metadata.entropyAnalysis.entropy;
    if (entropy < 3 || entropy > 7.8) {
      aiScore += 20;
      reasons.push(`Unusual entropy pattern: ${entropy.toFixed(2)}`);
    }
    
    // Check 4: PNG metadata analysis
    if (metadata.pngMetadata.isPNG) {
      if (!metadata.pngMetadata.metadata) {
        aiScore += 10;
        reasons.push('PNG missing metadata');
      } else {
        const pngMeta = metadata.pngMetadata.metadata.toLowerCase();
        if (pngMeta.includes('python') || pngMeta.includes('opencv') || pngMeta.includes('pillow')) {
          aiScore += 15;
          reasons.push('Found programming tool signatures in PNG metadata');
        }
      }
    }
    
    // Check 5: File size anomalies
    if (metadata.fileSize < 50000) { // Very small for a photo
      aiScore += 5;
      reasons.push('Unusually small file size');
    }
    
    // Check 6: JPEG APP markers anomalies
    if (metadata.jpegMarkers.isJPEG && metadata.jpegMarkers.appMarkers.length === 0) {
      aiScore += 8;
      reasons.push('JPEG missing standard APP markers');
    }
    
    // Determine final result
    const confidence = Math.min(100, aiScore);
    const isAI = confidence > 45; // Threshold
    
    return {
      isAI,
      confidence,
      reasons,
      metadata
    };
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIDetector;
}

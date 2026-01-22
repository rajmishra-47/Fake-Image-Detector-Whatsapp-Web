/**
 * Configuration for AI Detection Algorithm
 * Customize detection behavior and thresholds
 */

const CONFIG = {
  // Detection Thresholds
  DETECTION: {
    CONFIDENCE_THRESHOLD: 45,  // Score >= 45 = AI-generated
    MIN_ENTROPY: 3.0,           // Minimum expected entropy
    MAX_ENTROPY: 7.8,           // Maximum expected entropy
    MIN_FILE_SIZE: 50000        // Bytes
  },

  // Scoring Weights
  SCORING: {
    NO_EXIF: 15,
    NO_CAMERA_INFO: 10,
    AI_SIGNATURE: 25,
    UNUSUAL_ENTROPY: 20,
    PNG_NO_METADATA: 10,
    SMALL_FILE: 5,
    NO_JPEG_MARKERS: 8
  },

  // AI Tools Signatures
  AI_TOOLS: {
    STABLE_DIFFUSION: [
      'stable diffusion',
      'sd webui',
      'euler',
      'ddim',
      'pndm',
      'karras'
    ],
    DALL_E: [
      'dall-e',
      'openai',
      'dall_e'
    ],
    MIDJOURNEY: [
      'midjourney',
      'mjc',
      'niji',
      'mj::'
    ],
    DEEPDREAM: [
      'deepdream',
      'inception',
      'google'
    ],
    ARTBREEDER: [
      'artbreeder',
      'morphing'
    ],
    RUNWAYML: [
      'runway',
      'gen1',
      'gen2'
    ],
    CONTROLNET: [
      'controlnet',
      'control'
    ],
    LORA: [
      'lora',
      'lycoris'
    ]
  },

  // WhatsApp Selectors
  WHATSAPP: {
    IMAGE_SELECTORS: [
      'img[src*="blob"]',
      'img[data-testid*="msg"]',
      'img[class*="media"]',
      '[role="img"] img'
    ],
    MEDIA_CONTAINER: '[role="img"], [data-testid*="msg"], [class*="media"]'
  },

  // Feature Flags
  FEATURES: {
    AUTO_DETECT: true,           // Automatically detect images
    SHOW_BADGES: true,           // Show visual indicators
    STORE_HISTORY: true,         // Keep detection history
    DETAILED_ANALYSIS: true,     // Show detailed info
    NOTIFICATIONS: false         // Show notifications
  },

  // Performance
  PERFORMANCE: {
    MAX_HISTORY: 100,            // Max stored results
    SAMPLE_SIZE: 10000,          // Bytes to sample for entropy
    TIMEOUT: 5000,               // Detection timeout (ms)
    DEBOUNCE: 300                // Image processing debounce (ms)
  },

  // Logging
  DEBUG: false                    // Enable debug logging
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}

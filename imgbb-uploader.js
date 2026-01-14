// imgbb-uploader.js
// This file handles all ImgBB uploads and image management

const IMGBB_CONFIG = {
  API_KEY: "ba66a3ce5666e40aa22ecfafe73c0ea3",
  API_URL: "https://api.imgbb.com/1/upload",
  STORAGE_KEY_PREFIX: "imgbb_",
  
  // Image types and their storage keys
  IMAGE_TYPES: {
    HERO: "hero_image",
    PRODUCT: "product_image_",
    LOGO: "site_logo",
    BANNER: "banner_image"
  }
};

class ImgBBUploader {
  constructor() {
    this.apiKey = IMGBB_CONFIG.API_KEY;
    this.baseUrl = IMGBB_CONFIG.API_URL;
  }

  /**
   * Upload image to ImgBB
   * @param {File} imageFile - The image file to upload
   * @param {string} imageType - Type of image (hero, product, etc.)
   * @param {string} customName - Optional custom name for the image
   * @returns {Promise<string>} - Returns the ImgBB URL
   */
  async uploadImage(imageFile, imageType = "general", customName = "") {
    try {
      // Validate file
      if (!imageFile || !imageFile.type.startsWith('image/')) {
        throw new Error('Please select a valid image file');
      }

      // Check file size (max 10MB for ImgBB free tier)
      if (imageFile.size > 10 * 1024 * 1024) {
        throw new Error('Image size should be less than 10MB');
      }

      // Create FormData
      const formData = new FormData();
      formData.append('image', imageFile);
      
      // Add expiration if needed (default: never expire)
      // formData.append('expiration', '2592000'); // 30 days in seconds

      // Generate filename
      const timestamp = Date.now();
      const filename = customName || 
        `${imageType}_${timestamp}_${Math.random().toString(36).substring(7)}`;
      
      // Make API request to ImgBB
      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error?.message || 'Upload failed');
      }

      // Get the ImgBB URL
      const imgbbUrl = result.data.url;
      const imgbbDeleteUrl = result.data.delete_url; // Save for admin deletion if needed
      
      // Save to localStorage with type-specific key
      const storageKey = this.getStorageKey(imageType, customName);
      const imageData = {
        url: imgbbUrl,
        deleteUrl: imgbbDeleteUrl,
        timestamp: timestamp,
        type: imageType,
        name: filename,
        originalName: imageFile.name,
        size: imageFile.size
      };
      
      localStorage.setItem(storageKey, JSON.stringify(imageData));
      
      return imgbbUrl;
      
    } catch (error) {
      console.error('ImgBB Upload Error:', error);
      throw error;
    }
  }

  /**
   * Get storage key for image type
   * @param {string} imageType 
   * @param {string} identifier 
   * @returns {string}
   */
  getStorageKey(imageType, identifier = "") {
    switch(imageType) {
      case 'hero':
        return `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${IMGBB_CONFIG.IMAGE_TYPES.HERO}`;
      case 'product':
        return `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${IMGBB_CONFIG.IMAGE_TYPES.PRODUCT}${identifier}`;
      case 'logo':
        return `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${IMGBB_CONFIG.IMAGE_TYPES.LOGO}`;
      case 'banner':
        return `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${IMGBB_CONFIG.IMAGE_TYPES.BANNER}`;
      default:
        return `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${imageType}_${identifier || 'general'}`;
    }
  }

  /**
   * Get image URL from localStorage or default
   * @param {string} imageType 
   * @param {string} identifier 
   * @param {string} defaultUrl 
   * @returns {string}
   */
  getImageUrl(imageType, identifier = "", defaultUrl = "") {
    const storageKey = this.getStorageKey(imageType, identifier);
    const storedData = localStorage.getItem(storageKey);
    
    if (storedData) {
      try {
        const imageData = JSON.parse(storedData);
        return imageData.url;
      } catch (e) {
        console.error('Error parsing image data:', e);
      }
    }
    
    return defaultUrl;
  }

  /**
   * Get all uploaded images by type
   * @param {string} imageType 
   * @returns {Array}
   */
  getAllImagesByType(imageType) {
    const images = [];
    const prefix = `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${imageType}_`;
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(prefix)) {
        try {
          const imageData = JSON.parse(localStorage.getItem(key));
          images.push({
            key: key,
            ...imageData
          });
        } catch (e) {
          console.error(`Error parsing image data for key ${key}:`, e);
        }
      }
    }
    
    return images;
  }

  /**
   * Delete image from localStorage (doesn't delete from ImgBB)
   * @param {string} imageType 
   * @param {string} identifier 
   */
  deleteLocalImage(imageType, identifier = "") {
    const storageKey = this.getStorageKey(imageType, identifier);
    localStorage.removeItem(storageKey);
  }

  /**
   * Clear all images of a specific type
   * @param {string} imageType 
   */
  clearImagesByType(imageType) {
    const prefix = `${IMGBB_CONFIG.STORAGE_KEY_PREFIX}${imageType}_`;
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(prefix)) {
        localStorage.removeItem(key);
      }
    }
  }

  /**
   * Preload image and return promise
   * @param {string} url 
   * @returns {Promise<HTMLImageElement>}
   */
  preloadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  }

  /**
   * Validate image URL
   * @param {string} url 
   * @returns {Promise<boolean>}
   */
  async validateImageUrl(url) {
    try {
      await this.preloadImage(url);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Extract image info from ImgBB URL
   * @param {string} url 
   * @returns {Object|null}
   */
  parseImgBBUrl(url) {
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname.includes('imgbb.com') || urlObj.hostname.includes('ibb.co')) {
        return {
          isImgBB: true,
          fullUrl: url,
          filename: url.split('/').pop(),
          hostname: urlObj.hostname
        };
      }
    } catch (e) {
      // Not a valid URL
    }
    return null;
  }
}

// Create global instance
const imgBBUploader = new ImgBBUploader();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { imgBBUploader, ImgBBUploader };
}
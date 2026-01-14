// image-manager.js
// Admin-side image upload management

class ImageManager {
  constructor() {
    this.currentUploads = new Map();
    this.initEventListeners();
  }

  initEventListeners() {
    // Global dropzone handlers
    document.addEventListener('dragover', (e) => {
      if (e.target.closest('.image-upload-container')) {
        e.preventDefault();
      }
    });

    document.addEventListener('drop', (e) => {
      if (e.target.closest('.image-upload-container')) {
        e.preventDefault();
      }
    });
  }

  /**
   * Create upload interface for any element
   * @param {HTMLElement} container 
   * @param {Object} options 
   */
  createUploadInterface(container, options = {}) {
    const defaults = {
      imageType: 'general',
      identifier: '',
      maxSize: 10 * 1024 * 1024, // 10MB
      accept: 'image/*',
      onUploadStart: null,
      onUploadSuccess: null,
      onUploadError: null,
      onImageChange: null
    };

    const config = { ...defaults, ...options };

    // Create upload UI
    const uploadId = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const uploadUI = `
      <div class="imgbb-uploader" data-upload-id="${uploadId}">
        <div class="upload-preview-container" style="margin-bottom: 1rem;">
          <img class="current-image-preview" 
               src="${config.currentImage || ''}" 
               alt="Current image" 
               style="max-width: 100%; max-height: 200px; border-radius: 8px; ${!config.currentImage ? 'display: none;' : ''}">
        </div>
        
        <div class="image-upload-container upload-dropzone" 
             style="border: 2px dashed #ddd; border-radius: 10px; padding: 2rem; text-align: center; cursor: pointer; transition: all 0.3s;"
             data-image-type="${config.imageType}"
             data-identifier="${config.identifier}">
          <div class="upload-text">
            <i class="fas fa-cloud-upload-alt" style="font-size: 2rem; color: #757575; margin-bottom: 0.5rem;"></i>
            <p style="color: #757575; margin: 0.5rem 0;">Click or drag to upload image</p>
            <p style="font-size: 0.8rem; color: #999;">Max size: ${config.maxSize / (1024 * 1024)}MB</p>
          </div>
          <input type="file" 
                 class="upload-file-input" 
                 accept="${config.accept}"
                 style="display: none;">
        </div>
        
        <div class="upload-progress" style="display: none; margin-top: 1rem;">
          <div style="height: 4px; background: #eee; border-radius: 2px; overflow: hidden;">
            <div class="progress-bar" style="height: 100%; background: #E53935; width: 0%; transition: width 0.3s;"></div>
          </div>
          <p class="progress-text" style="font-size: 0.8rem; color: #757575; margin-top: 0.5rem; text-align: center;"></p>
        </div>
        
        <div class="upload-result" style="margin-top: 1rem; display: none;">
          <div class="success-message" style="background: #4CAF50; color: white; padding: 0.5rem; border-radius: 5px; display: none;">
            <i class="fas fa-check"></i> Image uploaded successfully
          </div>
          <div class="error-message" style="background: #f44336; color: white; padding: 0.5rem; border-radius: 5px; display: none;">
            <i class="fas fa-exclamation-triangle"></i> <span class="error-text"></span>
          </div>
        </div>
        
        <div class="upload-actions" style="margin-top: 1rem; display: flex; gap: 0.5rem;">
          <button class="btn-save-upload" style="flex: 1; background: #E53935; color: white; border: none; padding: 0.8rem; border-radius: 8px; cursor: pointer; display: none;">
            Save Changes
          </button>
          <button class="btn-cancel-upload" style="flex: 1; background: #757575; color: white; border: none; padding: 0.8rem; border-radius: 8px; cursor: pointer; display: none;">
            Cancel
          </button>
        </div>
      </div>
    `;

    container.innerHTML = uploadUI;
    this.setupUploadHandlers(container.querySelector(`[data-upload-id="${uploadId}"]`), config);
    
    return uploadId;
  }

  setupUploadHandlers(uploadElement, config) {
    const dropzone = uploadElement.querySelector('.upload-dropzone');
    const fileInput = uploadElement.querySelector('.upload-file-input');
    const previewImg = uploadElement.querySelector('.current-image-preview');
    const progressContainer = uploadElement.querySelector('.upload-progress');
    const progressBar = uploadElement.querySelector('.progress-bar');
    const progressText = uploadElement.querySelector('.progress-text');
    const resultContainer = uploadElement.querySelector('.upload-result');
    const successMessage = uploadElement.querySelector('.success-message');
    const errorMessage = uploadElement.querySelector('.error-message');
    const errorText = uploadElement.querySelector('.error-text');
    const btnSave = uploadElement.querySelector('.btn-save-upload');
    const btnCancel = uploadElement.querySelector('.btn-cancel-upload');

    let currentFile = null;

    // Click to upload
    dropzone.addEventListener('click', () => fileInput.click());

    // File input change
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
      }
    });

    // Drag and drop
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '#E53935';
      dropzone.style.background = 'rgba(229, 57, 53, 0.05)';
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = '#ddd';
      dropzone.style.background = '';
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '#ddd';
      dropzone.style.background = '';
      
      if (e.dataTransfer.files.length > 0) {
        handleFileSelect(e.dataTransfer.files[0]);
      }
    });

    // Handle file selection
    const handleFileSelect = (file) => {
      // Validate file
      if (!file.type.startsWith('image/')) {
        showError('Please select an image file');
        return;
      }

      if (file.size > config.maxSize) {
        showError(`File size exceeds ${config.maxSize / (1024 * 1024)}MB limit`);
        return;
      }

      currentFile = file;
      
      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src = e.target.result;
        previewImg.style.display = 'block';
        
        // Show save/cancel buttons
        btnSave.style.display = 'block';
        btnCancel.style.display = 'block';
      };
      reader.readAsDataURL(file);
    };

    // Save button click
    btnSave.addEventListener('click', async () => {
      if (!currentFile) return;
      
      // Call onUploadStart callback
      if (config.onUploadStart) {
        config.onUploadStart(currentFile);
      }
      
      // Show progress
      progressContainer.style.display = 'block';
      progressBar.style.width = '30%';
      progressText.textContent = 'Uploading to ImgBB...';
      
      try {
        // Upload to ImgBB
        const imgbbUrl = await imgBBUploader.uploadImage(
          currentFile, 
          config.imageType, 
          config.identifier
        );
        
        // Update progress
        progressBar.style.width = '100%';
        progressText.textContent = 'Upload complete!';
        
        // Show success
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
        
        // Call onUploadSuccess callback
        if (config.onUploadSuccess) {
          config.onUploadSuccess(imgbbUrl, currentFile);
        }
        
        // Call onImageChange callback if provided
        if (config.onImageChange) {
          config.onImageChange(imgbbUrl);
        }
        
        // Update preview with ImgBB URL
        setTimeout(() => {
          previewImg.src = imgbbUrl;
          progressContainer.style.display = 'none';
          btnSave.style.display = 'none';
          btnCancel.style.display = 'none';
          
          // Auto-hide success message
          setTimeout(() => {
            successMessage.style.display = 'none';
          }, 3000);
        }, 1000);
        
      } catch (error) {
        console.error('Upload failed:', error);
        showError(error.message || 'Upload failed');
        
        // Call onUploadError callback
        if (config.onUploadError) {
          config.onUploadError(error);
        }
      }
    });

    // Cancel button click
    btnCancel.addEventListener('click', () => {
      currentFile = null;
      fileInput.value = '';
      previewImg.style.display = 'none';
      btnSave.style.display = 'none';
      btnCancel.style.display = 'none';
      resultContainer.style.display = 'none';
    });

    // Helper function to show error
    const showError = (message) => {
      errorText.textContent = message;
      errorMessage.style.display = 'block';
      successMessage.style.display = 'none';
      resultContainer.style.display = 'block';
      progressContainer.style.display = 'none';
    };
  }

  /**
   * Quick upload function for simple cases
   * @param {File} file 
   * @param {string} imageType 
   * @param {string} identifier 
   * @returns {Promise<string>}
   */
  async quickUpload(file, imageType = 'general', identifier = '') {
    return await imgBBUploader.uploadImage(file, imageType, identifier);
  }

  /**
   * Get all image URLs for a page
   * @param {string} pageName 
   * @returns {Object}
   */
  getPageImages(pageName) {
    return {
      hero: imgBBUploader.getImageUrl('hero', pageName, ''),
      banner: imgBBUploader.getImageUrl('banner', pageName, ''),
      // Add more as needed
    };
  }
}

// Create global instance
const imageManager = new ImageManager();

// Admin helper function
function setupAdminImageUpload(imageType, elementId, options = {}) {
  const container = document.getElementById(elementId);
  if (!container) return;
  
  // Get current image if exists
  const currentImage = imgBBUploader.getImageUrl(imageType, options.identifier || '');
  
  imageManager.createUploadInterface(container, {
    imageType: imageType,
    identifier: options.identifier || '',
    currentImage: currentImage,
    onImageChange: options.onChange || null
  });
}

// Non-admin function to load images
function loadPageImages() {
  // Hero image for all pages
  const heroImageUrl = imgBBUploader.getImageUrl('hero', '', 
    'https://images.unsplash.com/photo-1518709268805-4e9042af2176?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80'
  );
  
  // Apply hero image if element exists
  const heroSection = document.getElementById('heroSection');
  if (heroSection) {
    heroSection.style.backgroundImage = `url('${heroImageUrl}')`;
  }
  
  // Logo image
  const logoUrl = imgBBUploader.getImageUrl('logo', '', '');
  if (logoUrl) {
    const logoElement = document.querySelector('.logo');
    if (logoElement && !logoElement.querySelector('img')) {
      logoElement.innerHTML = `<img src="${logoUrl}" alt="Site Logo" style="max-height: 40px;">`;
    }
  }
  
  return {
    hero: heroImageUrl,
    logo: logoUrl
  };
}

// Auto-load images when page loads
document.addEventListener('DOMContentLoaded', () => {
  // Only load images if not admin or on admin pages
  if (!window.location.pathname.includes('admin')) {
    loadPageImages();
  }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { imageManager, ImageManager, setupAdminImageUpload, loadPageImages };
}
// imgbb-manager.js
const IMGBB_CONFIG = {
  API_KEY: "ba66a3ce5666e40aa22ecfafe73c0ea3",
  GITHUB_FILE: "https://github.com/M0HM0H/TTN-ImgBB/blob/main/hero-image.json",
  GITHUB_API: "https://api.github.com/repos/YOUR_USERNAME/YOUR_REPO/contents/",
  GITHUB_TOKEN: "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" // Optional but recommended
};

class ImgBBManager {
  constructor() {
    this.apiKey = IMGBB_CONFIG.API_KEY;
    this.heroImageUrl = null;
  }

  // Upload image to ImgBB
  async uploadImage(file) {
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${this.apiKey}`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
      
      const result = await response.json();
      if (!result.success) throw new Error(result.error?.message || 'Upload failed');
      
      return result.data.url;
    } catch (error) {
      console.error('ImgBB Upload Error:', error);
      throw error;
    }
  }

  // Get hero image URL (reads from GitHub file)
  async getHeroImage() {
    try {
      // First try to get from GitHub
      const response = await fetch(IMGBB_CONFIG.GITHUB_FILE + '?t=' + Date.now());
      if (response.ok) {
        const data = await response.json();
        this.heroImageUrl = data.url;
        return data.url;
      }
    } catch (error) {
      console.log('Falling back to localStorage:', error);
    }
    
    // Fallback to localStorage
    const localUrl = localStorage.getItem('heroImage');
    if (localUrl) {
      this.heroImageUrl = localUrl;
      return localUrl;
    }
    
    // Return default
    return 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80';
  }

  // Save hero image URL to GitHub (admin only)
  async saveHeroImage(url) {
    try {
      // Save to localStorage as fallback
      localStorage.setItem('heroImage', url);
      this.heroImageUrl = url;
      
      // Try to save to GitHub if token is available
      if (IMGBB_CONFIG.GITHUB_TOKEN) {
        await this.saveToGitHub(url);
      }
      
      return true;
    } catch (error) {
      console.error('Save error:', error);
      // Still return true since localStorage was updated
      return true;
    }
  }

  // Save to GitHub (requires GitHub token)
  async saveToGitHub(url) {
    const content = {
      url: url,
      updated: new Date().toISOString()
    };

    const contentBase64 = btoa(JSON.stringify(content, null, 2));
    
    const response = await fetch(`${IMGBB_CONFIG.GITHUB_API}hero-image.json`, {
      method: 'PUT',
      headers: {
        'Authorization': `token ${IMGBB_CONFIG.GITHUB_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `Update hero image - ${new Date().toISOString()}`,
        content: contentBase64,
        sha: await this.getFileSHA()
      })
    });

    if (!response.ok) throw new Error('GitHub save failed');
  }

  async getFileSHA() {
    try {
      const response = await fetch(`${IMGBB_CONFIG.GITHUB_API}hero-image.json`, {
        headers: IMGBB_CONFIG.GITHUB_TOKEN ? {
          'Authorization': `token ${IMGBB_CONFIG.GITHUB_TOKEN}`
        } : {}
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.sha;
      }
    } catch (error) {
      return null;
    }
  }
}

// Create global instance
const imgBBManager = new ImgBBManager();
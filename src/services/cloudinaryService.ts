const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dibcnnwfe';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'Product scrolller';

export interface CloudinaryUploadResult {
  secureUrl: string;
  optimizedUrl: string;
  publicId: string;
  width?: number;
  height?: number;
}

export function optimizeCloudinaryUrl(url: string, width = 900): string {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

export function uploadToCloudinary(
  file: File,
  folder = 'petal-and-crumb',
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image size must be 10 MB or smaller.'));
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (!data.secure_url) {
            reject(new Error('Cloudinary returned an unexpected response without an image URL.'));
            return;
          }
          onProgress?.(100);
          resolve({
            secureUrl: data.secure_url,
            optimizedUrl: optimizeCloudinaryUrl(data.secure_url),
            publicId: data.public_id,
            width: data.width,
            height: data.height,
          });
        } catch {
          reject(new Error('Failed to parse Cloudinary upload response.'));
        }
      } else {
        let message = `Cloudinary upload failed (HTTP ${xhr.status}).`;
        try {
          const errData = JSON.parse(xhr.responseText);
          if (errData?.error?.message) {
            message = `Cloudinary error: ${errData.error.message}. Verify unsigned upload preset "${UPLOAD_PRESET}" on cloud "${CLOUD_NAME}".`;
          }
        } catch {
          // keep fallback message
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to Cloudinary. Please check your connection and try again.'));
    };

    xhr.send(formData);
  });
}

export const CLOUDINARY_PUBLIC_CONFIG = {
  cloudName: CLOUD_NAME,
  uploadPreset: UPLOAD_PRESET,
};

import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud, AlertCircle } from 'lucide-react';
import { uploadToCloudinary, CLOUDINARY_PUBLIC_CONFIG } from '../services/cloudinaryService';
import { ResilientImage } from './ResilientImage';

interface CloudinaryUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  multiple?: boolean;
  folder?: string;
  label?: string;
  helperText?: string;
}

export function CloudinaryUpload({
  value,
  onChange,
  multiple = false,
  folder = 'petal-and-crumb',
  label = 'Upload image',
  helperText,
}: CloudinaryUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    setProgress(5);

    const fileArray = multiple ? Array.from(files).slice(0, 6) : [files[0]];
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < fileArray.length; i++) {
        const res = await uploadToCloudinary(fileArray[i], folder, (pct) => {
          const overall = Math.round(((i + pct / 100) / fileArray.length) * 100);
          setProgress(overall);
        });
        uploadedUrls.push(res.secureUrl);
      }

      if (multiple) {
        onChange([...value, ...uploadedUrls].slice(0, 10));
      } else {
        onChange([uploadedUrls[0]]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = (index: number) => {
    onChange(value.filter((_, idx) => idx !== index));
  };

  const handleAddManualUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://') && !trimmed.startsWith('/')) {
      setError('Image URL must start with https:// or /');
      return;
    }
    setError(null);
    if (multiple) {
      onChange([...value, trimmed].slice(0, 10));
    } else {
      onChange([trimmed]);
    }
    setManualUrl('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium text-[#18211C]">{label}</label>
        <span className="text-xs text-[#5A645E]">
          Cloudinary · {CLOUDINARY_PUBLIC_CONFIG.cloudName}
        </span>
      </div>

      {value.length > 0 && (
        <div className={`grid gap-3 ${multiple ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 max-w-xs'}`}>
          {value.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-[#E7E2DA] bg-[#FAF9F7]"
            >
              <ResilientImage src={url} alt={`Uploaded asset ${idx + 1}`} />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label="Remove image"
                className="absolute top-2 right-2 p-1.5 rounded-md bg-white/95 text-[#A63D55] border border-[#E7E2DA] hover:bg-[#FBF1F3] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#1F4E3D] text-[#1F4E3D] bg-[#EFF5F2] rounded-lg hover:bg-[#E2EFE8] disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Uploading {progress}%
            </>
          ) : (
            <>
              <UploadCloud className="w-4 h-4" />
              {value.length > 0 && !multiple ? 'Replace via Cloudinary' : 'Upload via Cloudinary'}
            </>
          )}
        </button>

        <div className="flex-1 flex gap-2">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="Or paste image URL (https://...)"
            className="flex-1 min-w-0 px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white text-[#18211C] focus:border-[#1F4E3D] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddManualUrl}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-[#E7E2DA] text-[#18211C] rounded-lg hover:bg-[#FAF9F7] whitespace-nowrap"
          >
            <ImagePlus className="w-4 h-4" />
            Add URL
          </button>
        </div>
      </div>

      {uploading && (
        <div className="w-full h-1.5 bg-[#F4F1EC] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1F4E3D] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 text-xs text-[#A63D55] bg-[#FBF1F3] border border-[#F2D0D8] rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {helperText && <p className="text-xs text-[#5A645E]">{helperText}</p>}
    </div>
  );
}

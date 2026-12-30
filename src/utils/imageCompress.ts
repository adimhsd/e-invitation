export interface CompressedImage {
  mimeType: 'image/webp' | 'image/jpeg';
  dataBase64: string;
  sizeKB: number;
  previewUrl: string;
}

export interface CompressImageOptions {
  preferJpeg?: boolean;
}

const MAX_DIMENSION = 960;
const MAX_BASE64_LENGTH = 160_000;

async function compressDataUrl(
  dataUrl: string,
  options?: CompressImageOptions
): Promise<CompressedImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
    el.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar.');

  // Paint neutral white background for transparent PNGs converted to JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const tryEncode = (mime: 'image/webp' | 'image/jpeg', quality: number): string => {
    const out = canvas.toDataURL(mime, quality);
    const idx = out.indexOf(',');
    return idx >= 0 ? out.slice(idx + 1) : out;
  };

  let mimeType: 'image/webp' | 'image/jpeg' = options?.preferJpeg ? 'image/jpeg' : 'image/webp';
  let quality = options?.preferJpeg ? 0.82 : 0.8;
  let base64 = tryEncode(mimeType, quality);

  // Fallback to JPEG if browser cannot emit webp
  if (mimeType === 'image/webp') {
    const checkHeader = canvas.toDataURL('image/webp', 0.8);
    if (!checkHeader.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      base64 = tryEncode(mimeType, quality);
    }
  }

  while (base64.length > MAX_BASE64_LENGTH && quality > 0.32) {
    quality = Math.max(0.3, quality - 0.12);
    base64 = tryEncode(mimeType, quality);
  }

  if (base64.length > MAX_BASE64_LENGTH) {
    // Resize down further as final step
    const factor = 0.72;
    canvas.width = Math.max(1, Math.round(width * factor));
    canvas.height = Math.max(1, Math.round(height * factor));
    const ctx2 = canvas.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = '#ffffff';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
      base64 = tryEncode(mimeType, 0.55);
    }
  }

  if (base64.length > 175_000) {
    throw new Error('Gambar masih terlalu besar setelah kompresi. Coba gambar lain yang lebih ringan.');
  }

  const sizeKB = Math.round((base64.length * 0.75) / 1024);
  return {
    mimeType,
    dataBase64: base64,
    sizeKB,
    previewUrl: `data:${mimeType};base64,${base64}`,
  };
}

export async function compressImageFile(
  file: File,
  options?: CompressImageOptions
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran berkas awal terlalu besar (maksimal 12 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  return compressDataUrl(dataUrl, options);
}

export async function convertDataUrlToJpeg(dataUrl: string): Promise<CompressedImage> {
  return compressDataUrl(dataUrl, { preferJpeg: true });
}

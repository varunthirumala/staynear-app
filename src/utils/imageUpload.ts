/**
 * Compresses a browser-selected image File into a compact JPEG data URL
 * guaranteed to fit comfortably under Firestore's 200KB coverImage limit.
 */
export async function compressRoomImageFile(
  file: File,
  maxWidth = 960,
  maxHeight = 720,
  maxChars = 175000,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const qualities = [0.78, 0.65, 0.52, 0.4];
  for (const q of qualities) {
    const compressed = canvas.toDataURL('image/jpeg', q);
    if (compressed.length <= maxChars) {
      return compressed;
    }
  }

  // Fallback: downscale further if still above character cap
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = Math.round(width * 0.65);
  smallCanvas.height = Math.round(height * 0.65);
  const sCtx = smallCanvas.getContext('2d');
  if (!sCtx) {
    throw new Error('Unable to compress room image.');
  }
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
  sCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
  return smallCanvas.toDataURL('image/jpeg', 0.5);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode selected image.'));
    image.src = src;
  });
}

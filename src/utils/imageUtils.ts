/**
 * Mengubah ukuran dan mengompresi foto menggunakan HTML5 Canvas
 * agar lebar maksimal 800px, kualitas JPEG 0.6, dan ukuran string Base64 < 200KB.
 */
export async function compressImageToBase64(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih berkas gambar yang valid (JPG, PNG, atau WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Gambar tidak dapat dimuat.'));
    image.src = dataUrl;
  });

  const maxDim = 800;
  let targetWidth = img.width;
  let targetHeight = img.height;

  if (targetWidth > maxDim) {
    targetHeight = Math.round((targetHeight * maxDim) / targetWidth);
    targetWidth = maxDim;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak mendukung pemrosesan Canvas.');
  }

  let quality = 0.6;
  let result = '';
  const maxBase64Length = 200 * 1024; // < 200KB Base64 string

  for (let pass = 0; pass < 5; pass += 1) {
    canvas.width = Math.max(1, targetWidth);
    canvas.height = Math.max(1, targetHeight);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    result = canvas.toDataURL('image/jpeg', quality);
    if (result.length <= maxBase64Length) {
      return result;
    }

    // Reduce quality or dimensions progressively to guarantee < 200KB
    quality = Math.max(0.32, quality - 0.1);
    targetWidth = Math.round(targetWidth * 0.8);
    targetHeight = Math.round(targetHeight * 0.8);
  }

  if (result.length > maxBase64Length) {
    throw new Error('Ukuran gambar terlalu besar setelah kompresi. Gunakan foto yang lebih ringan.');
  }

  return result;
}

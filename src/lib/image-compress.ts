export async function compressImageToWebP(
  file: File,
  maxWidth = 1200,
  quality = 0.82,
): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (PNG, JPG, or WebP).");
  }

  const bitmap = await createImageBitmap(file);

  try {
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize image processor.");
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );

    if (!blob) {
      throw new Error("Failed to convert image to WebP.");
    }

    if (blob.size > 512 * 1024) {
      throw new Error("Compressed image still exceeds 512 KB. Try a simpler image.");
    }

    return blob;
  } finally {
    bitmap.close();
  }
}

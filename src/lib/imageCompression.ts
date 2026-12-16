/**
 * Compresses camera or gallery images on the client before upload
 * so product photos load fast on mobile data and stay well within
 * the 1 GB Supabase Storage free tier.
 * Dynamically imports `browser-image-compression` only when needed.
 */
export async function compressProductImage(file: File): Promise<File> {
  // Skip compression for tiny files (< 120 KB) or non-images
  if (!file.type.startsWith("image/") || file.size <= 120 * 1024) {
    return file;
  }

  try {
    const { default: imageCompression } = await import(
      "browser-image-compression"
    );
    const compressedBlob = await imageCompression(file, {
      maxSizeMB: 0.35,
      maxWidthOrHeight: 1400,
      useWebWorker: true,
      fileType: "image/webp",
      initialQuality: 0.82,
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([compressedBlob], `${baseName}.webp`, {
      type: compressedBlob.type || "image/webp",
      lastModified: Date.now(),
    });
  } catch {
    // Graceful fallback if browser lacks WebP/canvas support
    return file;
  }
}

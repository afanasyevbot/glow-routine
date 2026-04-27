import imageCompression from "browser-image-compression";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/upload-limits";

const ALLOWED_TYPES = ALLOWED_IMAGE_TYPES;
const MAX_FILE_SIZE = MAX_UPLOAD_BYTES;

type ValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function validateImageFile(file: File): ValidationResult {
  if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return { valid: false, error: "File must be an image (JPEG, PNG, or WebP)" };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File must be under 10MB" };
  }
  return { valid: true };
}

export async function stripExifViaCanvas(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Canvas toBlob failed"));
            return;
          }
          resolve(blob);
        },
        "image/jpeg",
        0.9
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };

    img.src = url;
  });
}

export async function processImageForUpload(file: File): Promise<Blob> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const stripped = await stripExifViaCanvas(file);
  const strippedFile = new File([stripped], file.name, { type: "image/jpeg" });
  const compressed = await imageCompression(strippedFile, {
    maxSizeMB: 0.2,
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    fileType: "image/jpeg",
  });

  return compressed;
}

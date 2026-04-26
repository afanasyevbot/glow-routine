// Shared between client (image-utils) and server (api/journal/upload).
// Server can't import image-utils directly because it pulls in
// browser-image-compression (client-only).

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Storage path for a journal photo. Single source so server and client can't drift. */
export function journalPhotoPath(userId: string, date: string, timestamp: number): string {
  return `${userId}/${date}-${timestamp}.jpg`;
}

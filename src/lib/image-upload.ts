import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase";

/**
 * Admin image uploads → Cloud Storage (article-images/{uid}/...).
 *
 * Storage rules only accept files from a signed-in admin (custom claim
 * `admin`, verified email), images only, under 5 MB. We shrink and convert
 * images to WebP in the browser first so pages stay fast.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_DIMENSION = 2000;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const ACCEPT_ATTR = ACCEPTED.join(",");

export class UploadError extends Error {}

async function compress(file: File): Promise<Blob> {
  // Keep GIFs as-is (may be animated).
  if (file.type === "image/gif") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UploadError("That file couldn't be read as an image.");
  }
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.85)
  );
  // Use the smaller of original/compressed (tiny PNGs can grow).
  if (!blob || (blob.size >= file.size && file.size <= MAX_UPLOAD_BYTES)) return file;
  return blob;
}

async function ensureAdminClaim(): Promise<string> {
  const user = getFirebaseAuth()?.currentUser;
  if (!user) throw new UploadError("Please sign in again to upload images.");
  let result = await user.getIdTokenResult();
  if (result.claims.admin !== true) {
    // Claims are added after sign-in by `npm run admins:sync`; refresh once.
    result = await user.getIdTokenResult(true);
  }
  if (result.claims.admin !== true) {
    throw new UploadError(
      "Your account isn't enabled for uploads yet. Run `npm run admins:sync` (see docs/DEPLOYMENT.md), then sign out and back in."
    );
  }
  return user.uid;
}

export async function uploadArticleImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const storage = getFirebaseStorage();
  if (!storage) throw new UploadError("Image upload isn't configured for this environment.");
  if (!ACCEPTED.includes(file.type)) {
    throw new UploadError("Use a JPG, PNG, WebP, GIF or AVIF image.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new UploadError("That image is too large (max 25 MB before compression).");
  }

  const uid = await ensureAdminClaim();
  const blob = await compress(file);
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new UploadError("Even after compression the image is over 5 MB. Try a smaller image.");
  }

  const ext = blob.type === "image/webp" ? "webp" : (file.name.split(".").pop() || "img").toLowerCase().replace(/[^a-z0-9]/g, "");
  const id = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const objectRef = ref(storage, `article-images/${uid}/${id}.${ext}`);

  const task = uploadBytesResumable(objectRef, blob, {
    contentType: blob.type || file.type,
    cacheControl: "public, max-age=31536000, immutable",
  });

  await new Promise<void>((resolve, reject) => {
    task.on(
      "state_changed",
      (snap) => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      (err) =>
        reject(
          new UploadError(
            err.code === "storage/unauthorized"
              ? "Upload refused by security rules (admin access or file type/size)."
              : `Upload failed: ${err.message}`
          )
        ),
      () => resolve()
    );
  });

  return getDownloadURL(objectRef);
}

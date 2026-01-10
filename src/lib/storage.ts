import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Uploads a base64 image to Firebase Storage and returns the download URL.
 * Images are stored under users/{userId}/photos/{timestamp}-{random}.jpg
 */
export async function uploadImage(
  base64Data: string,
  userId: string
): Promise<string> {
  if (!storage) {
    throw new Error('Firebase Storage not configured');
  }

  // Extract the base64 content (remove data:image/...;base64, prefix)
  const base64Content = base64Data.split(',')[1];
  if (!base64Content) {
    throw new Error('Invalid base64 image data');
  }

  // Convert base64 to blob
  const byteCharacters = atob(base64Content);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);

  // Determine content type from base64 prefix
  const mimeMatch = base64Data.match(/data:([^;]+);base64/);
  const contentType = mimeMatch?.[1] || 'image/jpeg';

  const blob = new Blob([byteArray], { type: contentType });

  // Generate unique filename
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const extension = contentType.split('/')[1] || 'jpg';
  const filename = `${timestamp}-${random}.${extension}`;

  // Upload to Firebase Storage
  const storageRef = ref(storage, `users/${userId}/photos/${filename}`);
  await uploadBytes(storageRef, blob, { contentType });

  // Get and return the download URL
  const downloadURL = await getDownloadURL(storageRef);
  return downloadURL;
}

/**
 * Uploads multiple base64 images and returns their download URLs.
 */
export async function uploadImages(
  base64Images: string[],
  userId: string
): Promise<string[]> {
  const uploadPromises = base64Images.map((img) => uploadImage(img, userId));
  return Promise.all(uploadPromises);
}

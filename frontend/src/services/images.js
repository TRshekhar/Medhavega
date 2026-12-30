import { api } from './api';
import { useMockApi } from '../config/env';
import { unwrap } from '../utils/apiData';

/*
  Pictures for questions (API.md 3a). Upload first, then send the imageId with the question.
  The server accepts JPEG, PNG or WebP, shrinks them and stores them as WebP.
  In demo mode the picture is shrunk in the browser and kept inside the question (this browser only).
*/

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

function readAsImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be read as a picture.'));
    };
    img.src = url;
  });
}

async function demoUpload(file) {
  const { img, url } = await readAsImage(file);
  const scale = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(img, 0, 0, width, height);
  URL.revokeObjectURL(url);
  return { imageId: Date.now() + Math.floor(Math.random() * 1000), url: canvas.toDataURL('image/webp', 0.8), alt: null, width, height };
}

// Checks the file before it is sent, so an obvious mistake does not wait for the network.
export function checkImageFile(file, maxBytes = DEFAULT_MAX_BYTES) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPEG, PNG or WebP picture.';
  if (file.size > maxBytes) return `That picture is larger than ${Math.round((maxBytes / 1048576) * 10) / 10} MB. Choose a smaller one.`;
  return '';
}

// Resolves with { imageId, url, alt, width, height }.
export async function uploadImage(file) {
  if (useMockApi) return demoUpload(file);
  const form = new FormData();
  form.append('image', file);
  return unwrap(await api.upload('/questions/images', form));
}

// { count, usedBytes, quotaBytes, maxFileBytes, maxDimension }, or null if it cannot be read.
export async function getImageUsage() {
  if (useMockApi) return null;
  try {
    return unwrap(await api.get('/questions/images/usage'));
  } catch {
    return null;
  }
}

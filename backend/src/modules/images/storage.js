const fs = require('node:fs/promises');
const path = require('node:path');
const { env } = require('../../config/env');

/**
 * Where image files live. A driver has three methods:
 *   put(key, buffer, mime)   store a file
 *   remove(key)              delete a file (a missing file is not an error)
 *   url(key)                 the address browsers load it from
 * IMAGE_STORAGE=local keeps files in a folder (development, small setups);
 * IMAGE_STORAGE=r2 uses a Cloudflare R2 bucket (any S3-compatible bucket works the same way);
 * IMAGE_STORAGE=imagekit uses ImageKit.io.
 * put() may return { storageKey } when the host needs more than our own key to find the file again (ImageKit
 * deletes by file id); that value is what gets saved in images.storage_key and given back to remove() and url().
 */

const CACHE_CONTROL = 'public, max-age=31536000, immutable'; // keys are random and never reused

const localRoot = path.resolve(__dirname, '../../../', env.IMAGE_LOCAL_DIR);
const baseUrl = env.IMAGE_PUBLIC_BASE_URL.replace(/\/+$/, '');

function localDriver() {
  const fileOf = (key) => {
    const file = path.resolve(localRoot, key);
    if (!file.startsWith(localRoot + path.sep)) throw new Error('Invalid storage key');
    return file;
  };
  return {
    name: 'local',
    async put(key, buffer) {
      const file = fileOf(key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, buffer);
    },
    async remove(key) {
      await fs.unlink(fileOf(key)).catch((err) => {
        if (err.code !== 'ENOENT') throw err;
      });
    },
    // No IMAGE_PUBLIC_BASE_URL -> a relative address, served by this backend under /media
    url: (key) => `${baseUrl || '/media'}/${key}`,
  };
}

function r2Driver() {
  const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  });
  return {
    name: 'r2',
    async put(key, buffer, mime) {
      await client.send(new PutObjectCommand({
        Bucket: env.R2_BUCKET, Key: key, Body: buffer, ContentType: mime, CacheControl: CACHE_CONTROL,
      }));
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
    },
    url: (key) => `${baseUrl}/${key}`,
  };
}

/**
 * ImageKit.io: files are uploaded with the REST API (private key as the Basic-auth user name) and deleted by file id.
 * The saved storage key is "<fileId>:<path>", for example "5f3c...a1:q/12/ab34.webp".
 * Browsers load  IMAGE_PUBLIC_BASE_URL + "/" + path  (the URL endpoint of your ImageKit account, or your own domain on it).
 */
const IMAGEKIT_UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload';
const IMAGEKIT_FILES_URL = 'https://api.imagekit.io/v1/files';

function imagekitDriver() {
  const auth = `Basic ${Buffer.from(`${env.IMAGEKIT_PRIVATE_KEY}:`).toString('base64')}`;
  const pathOf = (storageKey) => storageKey.slice(storageKey.indexOf(':') + 1);
  const fail = async (res, what) => {
    const body = await res.json().catch(() => ({}));
    throw new Error(`ImageKit ${what} failed (${res.status}): ${body.message || res.statusText}`);
  };
  return {
    name: 'imagekit',
    async put(key, buffer, mime) {
      const form = new FormData();
      form.append('file', new Blob([buffer], { type: mime }), path.posix.basename(key));
      form.append('fileName', path.posix.basename(key));
      form.append('folder', `/${path.posix.dirname(key)}`);
      form.append('useUniqueFileName', 'false'); // the name already is random
      form.append('isPrivateFile', 'false');
      const res = await fetch(IMAGEKIT_UPLOAD_URL, {
        method: 'POST', headers: { Authorization: auth }, body: form, signal: AbortSignal.timeout(env.IMAGE_STORAGE_TIMEOUT_MS),
      });
      if (!res.ok) await fail(res, 'upload');
      const file = await res.json();
      if (!file.fileId || !file.filePath) throw new Error('ImageKit upload gave an unexpected answer');
      return { storageKey: `${file.fileId}:${String(file.filePath).replace(/^\/+/, '')}` };
    },
    async remove(storageKey) {
      const fileId = storageKey.slice(0, storageKey.indexOf(':'));
      const res = await fetch(`${IMAGEKIT_FILES_URL}/${encodeURIComponent(fileId)}`, {
        method: 'DELETE', headers: { Authorization: auth }, signal: AbortSignal.timeout(env.IMAGE_STORAGE_TIMEOUT_MS),
      });
      if (res.status !== 204 && res.status !== 404) await fail(res, 'delete'); // 404 = already gone
    },
    url: (storageKey) => `${baseUrl}/${pathOf(storageKey)}`,
  };
}

let driver = null;
const create = () => ({ r2: r2Driver, imagekit: imagekitDriver }[env.IMAGE_STORAGE] || localDriver)();
const get = () => (driver ??= create());
/** Replaces the driver (used by tests). */
const setDriver = (d) => { driver = d; };

module.exports = { get, setDriver, localRoot, CACHE_CONTROL };

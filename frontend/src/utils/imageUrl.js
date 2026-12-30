import { apiOrigin } from '../config/env';

// A picture address from the API. With local storage the server sends "/media/..." (no host),
// so it is loaded from the API's own address. Full addresses and in-browser demo pictures stay as they are.
export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('/') && !url.startsWith('//')) return `${apiOrigin}${url}`;
  if (/^(https?:|data:image\/)/i.test(url)) return url;
  return '';
}

// How many pictures a question carries (the question itself plus its options).
export function pictureCount(question) {
  if (!question) return 0;
  const options = question.optionImages ? Object.values(question.optionImages).filter(Boolean).length : 0;
  return (question.image ? 1 : 0) + options;
}

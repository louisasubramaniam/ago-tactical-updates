const ALLOWED_TAGS = ['p', 'strong', 'em', 'b', 'i', 'u', 'ul', 'ol', 'li', 'br'];

export function sanitizeHtml(html: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('dompurify');
  const purify = mod.default ?? mod;
  return purify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: [],
  }) as string;
}

export function stripHtmlTags(html: string | undefined | null): string {
  if (!html) return '';
  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent ?? '';
  }
  let result = html;
  let prev;
  do {
    prev = result;
    result = result.replace(/<[^>]*>/g, '');
  } while (result !== prev);
  return result;
}

export function isHtmlContent(value: string | undefined | null): boolean {
  if (!value) return false;
  return /<\/?(p|strong|em|b|i|u|ul|ol|li|br)\b/i.test(value);
}

export function plainTextToHtml(value: string | undefined | null): string {
  if (!value) return '';
  if (isHtmlContent(value)) return value;
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return value
    .split('\n')
    .map((line) => `<p>${escape(line) || '<br>'}</p>`)
    .join('');
}

export function isHtmlEmpty(html: string | undefined | null): boolean {
  if (!html) return true;
  return stripHtmlTags(html).trim().length === 0;
}

export function countWords(html: string | undefined | null): number {
  const text = stripHtmlTags(html).trim();
  if (!text) return 0;
  return text.split(/\s+/).length;
}

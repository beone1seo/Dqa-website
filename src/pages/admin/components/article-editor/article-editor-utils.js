/**
 * Helpers of the article editor (Dashboard "المقالات").
 *
 * An article is structured data, never HTML: blocks (heading H2, paragraph, image) and, inside a
 * paragraph, text runs { t, b, l } (text, bold, link). The paragraph editor shows runs as editable
 * markup and reads them back from the DOM; only text, <strong>/<b>, <a href> and line breaks are
 * kept, everything else (pasted styles, scripts, other tags) is dropped. The API validates and
 * sanitizes again.
 */

export const LIMITS = {
  title: 160,
  h1: 160,
  excerpt: 320,
  alt: 200,
  caption: 300,
  heading: 200,
  paragraph: 6000,
  blocks: 200,
  metaTitle: 120,
  metaDescription: 320,
  keywords: 300,
  ogTitle: 120,
  ogDescription: 320,
};

/** Same rules as the API: a site path ("/services") or an http(s) URL without credentials. */
export function linkKind(href) {
  if (!href || href.length > 500 || /[\s"'<>\\`]/.test(href)) return null;
  if (href.startsWith('/')) return /^\/(?!\/)[A-Za-z0-9\-._~/%?#=&+]*$/.test(href) ? 'internal' : null;
  try {
    const url = new URL(href);
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password || !url.hostname.includes('.')) return null;
    return 'external';
  } catch {
    return null;
  }
}

/** Slug suggestion from a title written in English letters ('' for an Arabic title). */
export function suggestSlug(title) {
  return String(title ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** Editable markup of a paragraph's runs (all text escaped). */
export function runsToHtml(runs) {
  return (runs ?? [])
    .map((run) => {
      let html = escapeHtml(run.t).replace(/\n/g, '<br>');
      if (run.b) html = `<strong>${html}</strong>`;
      if (run.l) html = `<a href="${escapeHtml(run.l)}" title="${escapeHtml(`رابط إلى: ${run.l}`)}">${html}</a>`;
      return html;
    })
    .join('');
}

const BOLD_TAGS = new Set(['B', 'STRONG']);
const BLOCK_TAGS = new Set(['DIV', 'P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE']);

function weightOf(element) {
  const weight = element.style?.fontWeight;
  if (!weight) return null;
  if (weight === 'bold' || weight === 'bolder' || Number(weight) >= 600) return true;
  if (weight === 'normal' || weight === 'lighter' || Number(weight) < 600) return false;
  return null;
}

/** Runs of the paragraph editor's DOM (bold and links only; neighbours merged). */
export function domToRuns(root) {
  const runs = [];
  const push = (t, b, l) => {
    if (!t) return;
    const last = runs[runs.length - 1];
    if (last && last.b === b && last.l === l) last.t += t;
    else runs.push({ t, b, l });
  };
  const walk = (node, bold, link) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        push(child.nodeValue.replace(/\u00a0/g, ' ').replace(/\u200b/g, ''), bold, link);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName;
        if (tag === 'BR') {
          push('\n', bold, link);
          continue;
        }
        if (tag === 'SCRIPT' || tag === 'STYLE') continue;
        if (BLOCK_TAGS.has(tag) && runs.length && !runs[runs.length - 1].t.endsWith('\n')) push('\n', bold, link);
        const weight = weightOf(child);
        const nextBold = BOLD_TAGS.has(tag) ? true : weight ?? bold;
        const href = tag === 'A' ? child.getAttribute('href') ?? '' : null;
        walk(child, nextBold, href !== null ? (linkKind(href) ? href : '') : link);
      }
    }
  };
  walk(root, false, '');
  // Trailing line breaks the browser keeps for the caret are not content.
  if (runs.length) runs[runs.length - 1].t = runs[runs.length - 1].t.replace(/\n+$/, '');
  return runs.filter((run) => run.t);
}

export const paragraphLength = (runs) => (runs ?? []).reduce((sum, run) => sum + run.t.length, 0);
export const paragraphIsEmpty = (runs) => !(runs ?? []).some((run) => run.t.trim());

let keySeq = 0;
/** Stable React key of a block in the editor (never sent to the API). */
export const blockKey = () => `b${(keySeq += 1)}`;

export const newBlock = (type) =>
  type === 'heading'
    ? { _key: blockKey(), type: 'heading', text: '' }
    : type === 'image'
      ? { _key: blockKey(), type: 'image', image: null, alt: '', caption: '' }
      : { _key: blockKey(), type: 'paragraph', runs: [] };

export const EMPTY_FORM = {
  title: '',
  h1: '',
  slug: '',
  excerpt: '',
  cover: null,
  coverAlt: '',
  content: [],
  seo: { metaTitle: '', metaDescription: '', keywords: '', canonicalUrl: '', ogTitle: '', ogDescription: '', ogImage: null, index: true },
};

const imageOf = (value) => (value ? { key: value.key, url: value.url, width: value.width, height: value.height } : null);

/** The editor's form from the API's Dashboard view. */
export function formFromArticle(article) {
  return {
    title: article.title,
    h1: article.h1,
    slug: article.slug,
    excerpt: article.excerpt,
    cover: imageOf(article.cover),
    coverAlt: article.cover?.alt ?? '',
    content: article.content.map((block) =>
      block.type === 'image'
        ? { _key: blockKey(), type: 'image', image: imageOf(block), alt: block.alt, caption: block.caption }
        : block.type === 'paragraph'
          ? { _key: blockKey(), type: 'paragraph', runs: block.runs.map((run) => ({ t: run.t, b: run.b, l: run.l })) }
          : { _key: blockKey(), type: 'heading', text: block.text },
    ),
    seo: { ...article.seo, ogImage: imageOf(article.seo.ogImage) },
  };
}

/** The API body of the form (empty blocks left out). */
export function bodyFromForm(form) {
  return {
    title: form.title,
    h1: form.h1,
    slug: form.slug.trim().toLowerCase(),
    excerpt: form.excerpt,
    cover: form.cover ? { key: form.cover.key, alt: form.coverAlt } : null,
    content: form.content
      .filter((block) => (block.type === 'heading' ? block.text.trim() : block.type === 'image' ? block.image : !paragraphIsEmpty(block.runs)))
      .map((block) =>
        block.type === 'heading'
          ? { type: 'heading', text: block.text }
          : block.type === 'image'
            ? { type: 'image', key: block.image.key, alt: block.alt, caption: block.caption }
            : { type: 'paragraph', runs: block.runs.map((run) => ({ t: run.t, ...(run.b && { b: true }), ...(run.l && { l: run.l }) })) },
      ),
    seo: { ...form.seo, ogImage: form.seo.ogImage?.key ?? null },
  };
}

/**
 * The form as the public page shows it (Dashboard preview of unsaved changes is not offered: the
 * preview shows the saved article exactly as the API returns it).
 */
export function publicViewFromAdmin(article) {
  return {
    title: article.title,
    h1: article.h1 || article.title,
    excerpt: article.excerpt,
    publishedAt: article.publishedAt,
    path: article.path,
    cover: article.cover ? { url: article.cover.url, alt: article.cover.alt, width: article.cover.width, height: article.cover.height } : null,
    content: article.content.map((block) =>
      block.type === 'image'
        ? { type: 'image', url: block.url, alt: block.alt, caption: block.caption, width: block.width, height: block.height }
        : block.type === 'paragraph'
          ? { type: 'paragraph', runs: block.runs.map((run) => ({ text: run.t, bold: run.b, href: run.l, external: linkKind(run.l) === 'external' })) }
          : { type: 'heading', text: block.text },
    ),
  };
}

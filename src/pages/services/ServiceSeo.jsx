import { assetUrl } from '../../features/catalog/catalog-utils.js';

const SITE_NAME = 'دقة للحلول المالية والمراجعة';

/** Plain one-line text for meta tags (no line breaks, bounded length). */
const clean = (value, max) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/**
 * SEO metadata of one service page, as configured in the Admin Dashboard (website only; the API
 * sends `seo` to the website and never to the app). React 19 hoists these tags into <head> and
 * removes them when the page changes. Fallbacks: page title / service title, page text / service
 * description, header image / card image.
 */
export function ServiceSeo({ node }) {
  const seo = node.seo ?? {};
  const title = clean(seo.title || node.pageTitle || node.title, 120);
  const description = clean(seo.description || node.pageDescription || node.intro || node.description, 320);
  const image = assetUrl(seo.ogImageUrl || node.heroImageUrl || (node.visualType === 'image' ? node.imageUrl : ''));
  const url = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const fullTitle = `${title} | ${SITE_NAME}`;

  return (
    <>
      <title>{fullTitle}</title>
      {description ? <meta name="description" content={description} /> : null}
      {url ? <link rel="canonical" href={url} /> : null}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="ar_EG" />
      <meta property="og:title" content={title} />
      {description ? <meta property="og:description" content={description} /> : null}
      {url ? <meta property="og:url" content={url} /> : null}
      {image ? <meta property="og:image" content={image} /> : null}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      {description ? <meta name="twitter:description" content={description} /> : null}
      {image ? <meta name="twitter:image" content={image} /> : null}
    </>
  );
}

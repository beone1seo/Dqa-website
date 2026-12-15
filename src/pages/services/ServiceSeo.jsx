import { useSeoOverride } from '../../features/seo/use-seo-override.js';

/**
 * SEO metadata of one service page (website only; the API sends `seo` to the website and never to
 * the app). The values are handed to the site-wide SEO manager (features/seo/SeoManager.jsx),
 * which writes every tag into <head> and removes them on navigation, so nothing leaks between
 * pages.
 *
 * Priority: the service's own SEO settings (Services management) -> the service's page title /
 * text / images -> the "service pages" settings of "إدارة SEO" -> defaults.
 */
export function ServiceSeo({ node }) {
  const seo = node.seo ?? {};
  useSeoOverride({
    metaTitle: seo.title || '',
    explicitDescription: seo.description || '',
    explicitImage: seo.ogImageUrl || '',
    // The service's own canonical URL and noindex (Services management); '' / true = defaults.
    explicitCanonical: seo.canonicalUrl || '',
    ...(seo.robotsIndex === false && { noindex: true }),
    title: node.pageTitle || node.title || '',
    description: node.pageDescription || node.intro || node.description || '',
    image: node.heroImageUrl || (node.visualType === 'image' ? node.imageUrl : '') || '',
  });
  return null;
}

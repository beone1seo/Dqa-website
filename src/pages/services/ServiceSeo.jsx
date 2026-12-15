import { useSeoOverride } from '../../features/seo/use-seo-override.js';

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

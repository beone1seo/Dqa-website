import { useEffect } from 'react';

import { assetUrl } from '../catalog/catalog-utils.js';

/**
 * Article-only <head> extras the site-wide SEO manager does not manage (JSON-LD, publication
 * times, image size). They are also present in the prerendered HTML; this keeps them in step
 * on client navigation and removes them when the reader leaves the article.
 */
export function useArticleHeadExtras(article, canonical) {
  const key = article ? `${article.path}|${article.updatedAt}|${canonical}` : '';
  useEffect(() => {
    if (!article) return undefined;
    const remove = () => document.head.querySelectorAll('[data-dqa-article-ld], meta[property^="article:"], meta[property^="og:image:"]').forEach((node) => node.remove());
    remove();
    const meta = (property, content) => {
      if (!content) return;
      const element = document.createElement('meta');
      element.setAttribute('property', property);
      element.setAttribute('content', content);
      element.setAttribute('data-dqa-article-ld', '');
      document.head.appendChild(element);
    };
    meta('article:published_time', article.publishedAt);
    meta('article:modified_time', article.updatedAt);
    const image = article.seo.ogImageUrl || article.cover?.url || '';
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-dqa-article-ld', '');
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      // Same as the server-rendered page: the Meta Title entered in the Dashboard, else the H1.
      headline: (article.seo.metaTitle || article.h1 || article.title).slice(0, 110),
      description: article.seo.metaDescription || article.excerpt,
      ...(image && { image: [assetUrl(image)] }),
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      inLanguage: 'ar',
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    });
    document.head.appendChild(script);
    return remove;
    // Re-run only when the article or its address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

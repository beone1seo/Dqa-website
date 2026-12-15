import { Link, useParams } from 'react-router-dom';

import { useArticle } from '../../features/articles/article-data.js';
import { useArticleHeadExtras } from '../../features/articles/article-head.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useOldAddressRedirect } from '../../routes/useOldAddressRedirect.js';
import { CatalogEmpty, CatalogError } from '../services/ServiceBits.jsx';
import { ArticleScreen, ArticleScreenSkeleton } from './ArticleScreen.jsx';

const canonicalOf = (article) => {
  const value = article.seo.canonicalUrl;
  if (value.startsWith('/') && !value.startsWith('//')) return `${window.location.origin}${value}`;
  return value || `${window.location.origin}${article.path}`;
};

/**
 * One published article at /articles/<slug>. Its metadata comes from the article's own SEO settings
 * (Dashboard "المقالات"), with the same rules as the prerendered HTML the server returns for this
 * address, so crawlers and visitors see the same title, description, canonical URL and Open Graph.
 */
export default function ArticlePage() {
  const { slug = '' } = useParams();
  const { data: article, error, retry } = useArticle(slug);
  // 422: an address that cannot be an article's (invalid slug).
  const notFound = error?.status === 404 || error?.status === 422;
  // An article whose slug changed: its old address leads to the current one (normally answered by
  // the web server with a 301 already; this covers the app's own navigation and the development server).
  const oldAddress = useOldAddressRedirect(notFound);
  const missing = notFound && oldAddress === 'none';

  const seo = article?.seo;
  useSeoOverride(
    article
      ? {
          metaTitle: seo.metaTitle,
          title: article.title,
          explicitDescription: seo.metaDescription || article.excerpt,
          explicitKeywords: seo.keywords,
          explicitImage: seo.ogImageUrl || article.cover?.url || '',
          explicitCanonical: seo.canonicalUrl,
          explicitOgTitle: seo.ogTitle || seo.metaTitle || article.title,
          explicitOgDescription: seo.ogDescription || seo.metaDescription || article.excerpt,
          ogType: 'article',
          ...(!seo.index && { noindex: true }),
        }
      : missing
        ? { explicitTitle: 'المقال غير موجود', noindex: true }
        : null,
  );
  useArticleHeadExtras(article, article ? canonicalOf(article) : '');

  if (article && !missing) {
    return (
      <SiteLayout>
        <ArticleScreen article={article} />
      </SiteLayout>
    );
  }
  return (
    <SiteLayout>
      {missing ? (
        <div className="art-container">
          <CatalogEmpty
            title="المقال غير موجود"
            text="ربما تم تغيير رابط المقال أو إلغاء نشره."
            action={
              <Link title="تصفح كل مقالات دقة" to={ROUTES.articles} className="site-button site-button--primary">
                كل المقالات
              </Link>
            }
          />
        </div>
      ) : error && !notFound ? (
        <div className="art-container">
          <CatalogError error={error} onRetry={retry} />
        </div>
      ) : (
        <ArticleScreenSkeleton />
      )}
    </SiteLayout>
  );
}

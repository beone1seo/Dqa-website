import { Link } from 'react-router-dom';

import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { ArticleView } from '../../features/articles/ArticleContent.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

/**
 * The article page body: navy band with the breadcrumb (same band as the content pages), then the
 * article itself. Shared by the public page and the Dashboard preview.
 */
export function ArticleScreen({ article, banner = null }) {
  return (
    <>
      {banner}
      <section className="legal-hero art-hero art-hero--compact" aria-label="مسار التنقل">
        <div className="legal-hero__inner art-hero__inner">
          <nav className="breadcrumb" aria-label="مسار التنقل">
            <ol>
              <li>
                <Link title="الصفحة الرئيسية لموقع دقة" to={ROUTES.home}>الرئيسية</Link>
              </li>
              <li>
                <Link title="كل مقالات دقة" to={ROUTES.articles}>المقالات</Link>
              </li>
              <li aria-current="page">{article.title}</li>
            </ol>
          </nav>
        </div>
      </section>
      <div className="art-container art-container--narrow">
        <ArticleView article={article} />
        <div className="art-article__footer">
          <Link title="الرجوع إلى قائمة المقالات" to={ROUTES.articles} className="site-button site-button--primary">
            كل المقالات
          </Link>
        </div>
      </div>
    </>
  );
}

/** First load of an article: its own frame (band, title, date, cover, paragraphs). */
export function ArticleScreenSkeleton() {
  return (
    <>
      <section className="legal-hero art-hero art-hero--compact" aria-hidden="true">
        <div className="legal-hero__inner art-hero__inner">
          <SkeletonText lineHeight={18} width="40%" />
        </div>
      </section>
      <SkeletonGroup label="جارٍ تحميل المقال…" className="art-container art-container--narrow">
        <div className="art-article">
          <SkeletonText lineHeight={44} lines={2} lastWidth="55%" />
          <SkeletonText lineHeight={20} width="25%" />
          <Skeleton className="art-article__cover" aspectRatio="16 / 9" />
          <SkeletonText lineHeight={30} lines={5} lastWidth="40%" />
        </div>
      </SkeletonGroup>
    </>
  );
}

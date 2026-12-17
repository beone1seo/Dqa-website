import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { formatArticleDate, useArticleList } from '../../features/articles/article-data.js';
import { assetUrl } from '../../features/catalog/catalog-utils.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { useSeoSettings } from '../../features/seo/seo-store.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { SiteButtons, SiteHeroImage, SiteHeroStatus, SiteHeroText, SitePageSections } from '../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../features/content-pages/site-pages-store.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError } from '../services/ServiceBits.jsx';

const pageHref = (page) => (page > 1 ? `${ROUTES.articles}?page=${page}` : ROUTES.articles);

export default function ArticlesPage() {
  const [params] = useSearchParams();
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const { data, error, retry } = useArticleList(page);
  // Header and extra sections from "إدارة الصفحات" (page "articles").
  const managed = useSitePage('articles');
  const hero = managed.data?.hero;

  // An admin's Meta Title is used as written; otherwise "المقالات | <site>".
  const custom = (useSeoSettings().data ?? []).find((entry) => entry.key === 'articles')?.custom;
  useSeoOverride({
    ...(custom?.metaTitle ? {} : { explicitTitle: 'المقالات' }),
    ...(page > 1 && { explicitCanonical: `${window.location.origin}${pageHref(page)}` }),
  });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  const pages = data?.pagination.pages ?? 1;

  return (
    <SiteLayout>
      <section className="legal-hero art-hero" aria-labelledby="articles-heading">
        <div className="legal-hero__inner art-hero__inner">
          <nav className="breadcrumb" aria-label="مسار التنقل">
            <ol>
              <li>
                <Link title="العودة إلى الصفحة الرئيسية من المقالات" to={ROUTES.home}>الرئيسية</Link>
              </li>
              <li aria-current="page">{hero?.title ?? ''}</li>
            </ol>
          </nav>
          {hero ? (
            <>
              {hero.badge ? <span className="sp-badge sp-badge--dark">{hero.badge}</span> : null}
              <h1 id="articles-heading" className="legal-hero__title">
                {hero.title}
              </h1>
              <SiteHeroText hero={hero} subtitleClass="legal-hero__intro" />
              <SiteButtons buttons={hero.buttons} />
              <SiteHeroImage image={hero.image} />
            </>
          ) : (
            <SiteHeroStatus resource={managed} />
          )}
        </div>
      </section>

      <div className="art-container">
        {data ? (
          data.articles.length ? (
            <>
              <ul className="art-grid">
                {data.articles.map((article) => (
                  <li key={article.slug}>
                    <ArticleCard article={article} />
                  </li>
                ))}
              </ul>
              {pages > 1 ? <Pagination page={page} pages={pages} /> : null}
            </>
          ) : (
            <CatalogEmpty
              title={page > 1 ? 'لا توجد مقالات في هذه الصفحة' : 'لا توجد مقالات منشورة حالياً'}
              text={page > 1 ? null : 'تابعنا قريباً لقراءة أحدث المقالات.'}
              action={
                page > 1 ? (
                  <Link title="الصفحة الأولى من المقالات" to={ROUTES.articles} className="site-button site-button--primary">
                    الصفحة الأولى
                  </Link>
                ) : null
              }
            />
          )
        ) : error ? (
          <CatalogError error={error} onRetry={retry} />
        ) : (
          <ArticlesSkeleton />
        )}
      </div>
      <SitePageSections page={managed.data} className="art-container" />
    </SiteLayout>
  );
}

function ArticleCard({ article }) {
  return (
    <Link title={`قراءة مقال «${article.title}»`} to={article.path} className="art-card">
      {article.cover ? (
        <img
          className="art-card__image"
          src={assetUrl(article.cover.thumbUrl)}
          alt={article.cover.alt || `صورة غلاف مقال «${article.title}»`}
          width={640}
          height={Math.round((640 * article.cover.height) / article.cover.width)}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span className="art-card__image art-card__image--empty" aria-hidden="true">
          <Icon name="article" size={36} />
        </span>
      )}
      <span className="art-card__body">
        <time className="art-card__date" dateTime={article.publishedAt}>
          {formatArticleDate(article.publishedAt)}
        </time>
        <span className="art-card__title">{article.title}</span>
        {article.excerpt ? <span className="art-card__text">{article.excerpt}</span> : null}
        <span className="art-card__more">
          اقرأ المقال
          <Icon name="arrow_back" size={18} />
        </span>
      </span>
    </Link>
  );
}

function Pagination({ page, pages }) {
  const numbers = Array.from({ length: pages }, (_, index) => index + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="art-pagination" aria-label="صفحات المقالات">
      {page > 1 ? (
        <Link title={`صفحة المقالات رقم ${(page - 1).toLocaleString('ar-EG')} (السابقة)`} to={pageHref(page - 1)} className="art-pagination__step" rel="prev">
          <Icon name="arrow_forward" size={18} />
          السابق
        </Link>
      ) : null}
      {numbers.map((n, index) => (
        <span key={n} className="art-pagination__group">
          {index > 0 && n - numbers[index - 1] > 1 ? <span className="art-pagination__gap">…</span> : null}
          <Link title={`صفحة المقالات رقم ${n.toLocaleString('ar-EG')}`} to={pageHref(n)} className={`art-pagination__page${n === page ? ' is-current' : ''}`} aria-current={n === page ? 'page' : undefined}>
            {n.toLocaleString('ar-EG')}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link title={`صفحة المقالات رقم ${(page + 1).toLocaleString('ar-EG')} (التالية)`} to={pageHref(page + 1)} className="art-pagination__step" rel="next">
          التالي
          <Icon name="arrow_back" size={18} />
        </Link>
      ) : null}
    </nav>
  );
}

function ArticlesSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل المقالات…" as="ul" className="art-grid">
      {Array.from({ length: 6 }, (_, index) => (
        <li key={index}>
          <div className="art-card">
            <Skeleton className="art-card__image" aspectRatio="16 / 10" />
            <span className="art-card__body">
              <SkeletonText lineHeight={18} width="35%" />
              <SkeletonText lineHeight={28} lines={2} lastWidth="70%" />
              <SkeletonText lineHeight={24} lines={2} lastWidth="50%" />
            </span>
          </div>
        </li>
      ))}
    </SkeletonGroup>
  );
}

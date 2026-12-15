import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { adminArticlePath, ROUTES } from '../../routes/routeConfig.js';
import { CatalogError } from '../services/ServiceBits.jsx';
import { ArticleScreen, ArticleScreenSkeleton } from '../articles/ArticleScreen.jsx';
import { publicViewFromAdmin } from './components/article-editor/article-editor-utils.js';

/**
 * Preview of an article (draft or published) exactly as the website shows it: same frame and
 * components as /articles/<slug>, from the saved version. Dashboard only (admins with the
 * "view" permission of المقالات); never indexed (the SEO manager ignores /admin pages).
 */
export default function AdminArticlePreviewPage() {
  const { id = '' } = useParams();
  const [state, setState] = useState({ status: 'loading', article: null, error: null });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    adminApi
      .article(id)
      .then(({ article }) => active && setState({ status: 'ready', article, error: null }))
      .catch((error) => active && setState({ status: 'error', article: null, error }));
    return () => {
      active = false;
    };
  }, [id, retry]);

  const article = state.article;
  const banner = (
    <div className="art-preview-banner" role="status">
      <Icon name="visibility" size={18} />
      <span>
        معاينة المقال {article ? (article.status === 'published' ? '(منشور)' : '(مسودة، غير ظاهر على الموقع)') : ''}
      </span>
      <Link title="الرجوع إلى تحرير هذا المقال" to={adminArticlePath(id)} className="site-button site-button--primary">
        العودة إلى التحرير
      </Link>
      <Link title="قائمة المقالات في لوحة التحكم" to={ROUTES.adminArticles} className="site-button">
        كل المقالات
      </Link>
    </div>
  );

  return (
    <SiteLayout>
      {article ? (
        <ArticleScreen article={publicViewFromAdmin(article)} banner={banner} />
      ) : state.status === 'error' ? (
        <>
          {banner}
          <div className="art-container">
            <CatalogError error={state.error} onRetry={() => setRetry((value) => value + 1)} />
          </div>
        </>
      ) : (
        <>
          {banner}
          <ArticleScreenSkeleton />
        </>
      )}
    </SiteLayout>
  );
}

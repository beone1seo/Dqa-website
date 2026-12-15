import { Link } from 'react-router-dom';

import { assetUrl } from '../catalog/catalog-utils.js';
import { formatArticleDate } from './article-data.js';

export function ArticleView({ article }) {
  return (
    <article className="art-article">
      <header className="art-article__header">
        <h1 className="art-article__title">{article.h1 || article.title}</h1>
        {article.publishedAt ? (
          <p className="art-article__date">
            <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time>
          </p>
        ) : null}
      </header>
      {article.cover ? (
        <img
          className="art-article__cover"
          src={assetUrl(article.cover.url)}
          alt={article.cover.alt || article.title}
          width={article.cover.width}
          height={article.cover.height}
          fetchPriority="high"
        />
      ) : null}
      {article.excerpt ? <p className="art-article__excerpt">{article.excerpt}</p> : null}
      <div className="art-content">
        {article.content.map((block, index) => (
          <ArticleBlock key={index} block={block} />
        ))}
      </div>
    </article>
  );
}

function ArticleBlock({ block }) {
  if (block.type === 'heading') return <h2>{block.text}</h2>;
  if (block.type === 'image') {
    return (
      <figure className="art-content__figure">
        <img src={assetUrl(block.url)} alt={block.alt || block.caption || 'صورة توضيحية من المقال'} width={block.width} height={block.height} loading="lazy" decoding="async" />
        {block.caption ? <figcaption>{block.caption}</figcaption> : null}
      </figure>
    );
  }
  return (
    <p>
      {block.runs.map((run, index) => (
        <Run key={index} run={run} />
      ))}
    </p>
  );
}

function Run({ run }) {
  const text = run.bold ? <strong>{run.text}</strong> : run.text;
  if (!run.href) return text;
  if (run.external) {
    return (
      <a title={`${run.text} (موقع خارجي، يفتح في نافذة جديدة)`} href={run.href} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    );
  }
  return <Link title={`الانتقال إلى: ${run.text}`} to={run.href}>{text}</Link>;
}

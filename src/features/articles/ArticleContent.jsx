import { Link } from 'react-router-dom';

import { assetUrl } from '../catalog/catalog-utils.js';
import { formatArticleDate } from './article-data.js';

/**
 * One article as readers see it: H1, publication date, cover, short description and the content
 * blocks (H2 sub-headings, paragraphs with bold text and links, images with captions). Used by the
 * public article page and by the Dashboard preview, so the preview is exactly the published look.
 *
 * Content is structured data from the API (never HTML): every text is rendered as text, internal
 * links use the router, external links open in a new tab without access to this page.
 *
 * @param {{ article: { h1: string, title: string, excerpt: string, publishedAt: string | null,
 *   cover: { url: string, alt: string, width: number, height: number } | null, content: object[] } }} props
 */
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

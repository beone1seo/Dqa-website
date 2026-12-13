import { useId, useState } from 'react';

import { Icon } from '../../design-system/Icon.jsx';
import { SEO_CONTENT_LIMITS, splitSeoContent } from './seo-content.js';

/** A paragraph that starts after a cut is hidden as a whole (no empty line is left). */
const paragraphClass = ({ lead, mid }) => `seo-content__text${lead ? '' : mid ? ' seo-content__mid' : ' seo-content__rest'}`;

/**
 * "محتوى SEO" at the end of a page (title and text from the Dashboard). Collapsed, it shows the first
 * 200 characters (150 on mobile) with "اقرأ المزيد". The whole text is always in the HTML: the
 * shortening is CSS only (index.css). Above 1,500 characters nothing is shown on screen.
 */
export function SeoContentSection({ heading, body, className = '' }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const { length, paragraphs } = splitSeoContent(body);
  const label = heading || undefined;

  if (length > SEO_CONTENT_LIMITS.visible) {
    return (
      <section className="seo-content-offscreen" aria-label={label}>
        {heading ? <h2>{heading}</h2> : null}
        {paragraphs.map(({ lead, mid, rest }, index) => (
          <p key={index}>{`${lead}${mid}${rest}`}</p>
        ))}
      </section>
    );
  }

  const expandable = length > SEO_CONTENT_LIMITS.mobile;
  // 151-200 characters: everything fits on desktop, only mobile needs the button.
  const mobileOnly = length <= SEO_CONTENT_LIMITS.desktop;
  return (
    <section className={`seo-content${open ? ' is-open' : ''} ${className}`.trim()} aria-label={label}>
      <div className="seo-content__inner">
        {heading ? <h2 className="seo-content__title">{heading}</h2> : null}
        {paragraphs.length ? (
          <div className="seo-content__body" id={bodyId}>
            {paragraphs.map((paragraph, index) => (
              <p key={index} className={paragraphClass(paragraph)}>
                {paragraph.lead}
                {paragraph.mobileEnd ? (
                  <span className="seo-content__dots seo-content__dots--mobile" aria-hidden="true">
                    …
                  </span>
                ) : null}
                {paragraph.mid ? <span className="seo-content__mid">{paragraph.mid}</span> : null}
                {paragraph.desktopEnd ? (
                  <span className="seo-content__mid seo-content__dots" aria-hidden="true">
                    …
                  </span>
                ) : null}
                {paragraph.rest ? <span className="seo-content__rest">{paragraph.rest}</span> : null}
              </p>
            ))}
          </div>
        ) : null}
        {expandable ? (
          <button
            type="button"
            className={`seo-content__toggle${mobileOnly ? ' seo-content__toggle--mobile' : ''}`}
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((value) => !value)}>
            <span>{open ? 'اقرأ أقل' : 'اقرأ المزيد'}</span>
            <Icon name="expand_more" size={20} />
          </button>
        ) : null}
      </div>
    </section>
  );
}

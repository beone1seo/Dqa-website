import { Icon } from '../../design-system/Icon.jsx';

const ICONS = { result: 'recommend', info: 'info', warning: 'warning', legal: 'gavel', duration: 'schedule', help: 'support_agent' };

/** Message boxes of a questionnaire (below an answer, above the questions, on the result page). */
export function MessageBlocks({ blocks, live = false }) {
  if (!blocks.length) return null;
  return (
    <div className="qst-blocks" role={live ? 'status' : undefined}>
      {blocks.map((block, index) => (
        <div key={index} className={`qst-block qst-block--${block.tone}`}>
          <Icon name={ICONS[block.tone] ?? 'info'} size={22} className="qst-block__icon" />
          <div className="qst-block__copy">
            {block.title ? <p className="qst-block__title">{block.title}</p> : null}
            {block.text ? <p className="qst-block__text">{block.text}</p> : null}
            {block.items.length ? (
              <ul className="qst-block__items">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

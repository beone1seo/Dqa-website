/**
 * Content-shaped loading placeholders (styles: src/styles/skeleton.css).
 *
 *  - <SkeletonGroup> wraps one loading section (card, list, grid, table): announced once to screen
 *    readers as a polite status, revealed only after 150ms so short requests never flash.
 *    Give it the real section's layout class so the placeholders sit exactly where content will.
 *  - <Skeleton> is one block; <SkeletonText> stands for text lines at the real line height.
 *
 * Skeletons only replace data that has never loaded: pages keep showing cached data while
 * refetching, and render their own empty / error states. Never put static or mock data here.
 */

export function SkeletonGroup({ label, as: Tag = 'div', inverse = false, className = '', children, ...rest }) {
  return (
    <Tag className={`sk-group${inverse ? ' sk-group--inverse' : ''}${className ? ` ${className}` : ''}`} role="status" aria-live="polite" aria-busy="true" {...rest}>
      <span className="sk-sr">{label}</span>
      {children}
    </Tag>
  );
}

/** One block. `width` / `height` accept any CSS length; `circle` for avatars / round icons. */
export function Skeleton({ width, height, radius, circle = false, aspectRatio, className = '', style }) {
  return (
    <span
      className={`sk${circle ? ' sk--circle' : ''}${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius, aspectRatio, ...style }}
      aria-hidden="true"
    />
  );
}

/**
 * Text lines. `lineHeight` (px) is the real text's line height, so the placeholder takes exactly
 * its space; the last of several lines is shorter, like a paragraph.
 */
export function SkeletonText({ lineHeight = 22, lines = 1, width = '100%', lastWidth = '60%', center = false, className = '' }) {
  const bar = Math.max(6, Math.round(lineHeight * 0.5));
  return (
    <span className={`sk-text${center ? ' sk-text--center' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="sk-text__line" style={{ height: lineHeight }}>
          <Skeleton width={lines > 1 && index === lines - 1 ? lastWidth : width} height={bar} radius={bar / 2} />
        </span>
      ))}
    </span>
  );
}

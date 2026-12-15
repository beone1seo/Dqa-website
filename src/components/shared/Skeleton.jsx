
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

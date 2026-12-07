/**
 * DQA icon for React (web). Material Symbols Outlined via font ligatures.
 * Requires design-system/web/fonts.css. Uses the same icon names as the mobile <Icon />.
 */
const DIRECTIONAL = new Set(['arrow_back', 'arrow_forward', 'chevron_left', 'chevron_right', 'logout']);
const SIZES = { sm: 16, md: 20, lg: 24, xl: 32 };

export function Icon({ name, size = 'lg', label, className = '', style }) {
  const px = typeof size === 'number' ? size : SIZES[size];
  const classes = ['material-symbols-outlined', DIRECTIONAL.has(name) && 'icon-directional', className]
    .filter(Boolean)
    .join(' ');
  return (
    <span
      className={classes}
      style={{ fontSize: px, width: px, height: px, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}>
      {name}
    </span>
  );
}

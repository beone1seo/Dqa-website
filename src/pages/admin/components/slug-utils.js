/** Slug format shared with the backend (lower-case words separated by single dashes). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Lower-case, spaces and underscores to dashes (what the backend stores). */
export const normalizeSlug = (value) => String(value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');

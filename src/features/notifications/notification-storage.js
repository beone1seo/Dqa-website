/**
 * Local, non-personal notification settings:
 *  - installation id: random id of this browser, so a refreshed subscription replaces the old one,
 *  - preference: 'enabled' | 'disabled' (chosen in settings) | 'dismissed' ("not now" on the prompt).
 *    null means the user has not decided yet, which is the only state that shows the prompt.
 */
const INSTALLATION_KEY = 'dqa.push.installation.v1';
const PREFERENCE_KEY = 'dqa.push.preference.v1';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode): the choice only lasts for this visit */
  }
}

export function installationId() {
  let id = read(INSTALLATION_KEY);
  if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
    id = crypto.randomUUID().replaceAll('-', '');
    write(INSTALLATION_KEY, id);
  }
  return id;
}

/** @returns {'enabled' | 'disabled' | 'dismissed' | null} */
export function readPreference() {
  const value = read(PREFERENCE_KEY);
  return value === 'enabled' || value === 'disabled' || value === 'dismissed' ? value : null;
}

/** @param {'enabled' | 'disabled' | 'dismissed'} value */
export function writePreference(value) {
  write(PREFERENCE_KEY, value);
}

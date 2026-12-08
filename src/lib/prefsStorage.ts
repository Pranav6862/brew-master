/**
 * Preference storage, and the migration that follows the brand rename.
 * ------------------------------------------------------------------
 * The public brand changed from KISSA-01 to Brew-master, and the
 * localStorage key changed with it. Anyone who already used the app has
 * their settings, their sculpted curves and their shot log under the old
 * key, so the old value is migrated forward on first load.
 *
 * The migration is deliberately conservative:
 *
 *   1. The current key always wins. If it already holds something, the
 *      legacy key is stale by definition and is cleaned up.
 *   2. The legacy key is only removed once the copy has been read back and
 *      matched byte for byte. A failed write (quota exceeded, storage
 *      disabled, private mode) leaves the legacy key in place and the
 *      migration is retried on the next load — so a settings loss is not
 *      possible.
 *
 * The logic lives here, apart from the React component, so it can be
 * tested directly: see scripts/test-prefs-migration.mjs.
 */

/** localStorage key for user preferences, custom curves and shot logs. */
export const STORAGE_KEY = 'brew-master-prefs-v1';

/** The pre-rename key. Read once, then migrated into STORAGE_KEY. */
export const LEGACY_STORAGE_KEY = 'kissa-01-prefs-v1';

/** Anything larger than this is ignored — each field is sanitised on parse. */
export const MAX_PREFS_BYTES = 200_000;

/** The slice of the Web Storage API this module needs. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface MigrationResult {
  /** Raw JSON to hand to the parser, or null when nothing is stored. */
  raw: string | null;
  /** True when the value was copied from the legacy key to the current key. */
  migrated: boolean;
  /** True when the legacy key was removed after a verified copy. */
  cleanedUp: boolean;
}

/**
 * Read the stored preferences, migrating them forward from the pre-rename
 * key if necessary. Never throws: every storage call is guarded, because
 * `localStorage` access throws outright in some privacy modes.
 */
export function migratePrefs(storage: StorageLike): MigrationResult {
  let current: string | null = null;
  try {
    current = storage.getItem(STORAGE_KEY);
  } catch {
    return { raw: null, migrated: false, cleanedUp: false };
  }

  if (current) {
    // The current key already holds a value — it wins. Anything under the
    // legacy key is stale and can go.
    let cleanedUp = false;
    try {
      storage.removeItem(LEGACY_STORAGE_KEY);
      cleanedUp = true;
    } catch {
      // ignore — a stale legacy key is harmless
    }
    return { raw: current, migrated: false, cleanedUp };
  }

  let legacy: string | null = null;
  try {
    legacy = storage.getItem(LEGACY_STORAGE_KEY);
  } catch {
    return { raw: null, migrated: false, cleanedUp: false };
  }
  if (!legacy) {
    return { raw: null, migrated: false, cleanedUp: false };
  }

  // Copy forward, then verify the copy landed before deleting the original.
  try {
    storage.setItem(STORAGE_KEY, legacy);
  } catch {
    // Quota exceeded or storage disabled. Keep the legacy key and let the
    // next load retry; the legacy value is still returned so this session
    // sees the user's settings.
    return { raw: legacy, migrated: false, cleanedUp: false };
  }

  let stored: string | null = null;
  try {
    stored = storage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }

  if (stored !== legacy) {
    // The write did not stick. Do not delete the only copy.
    return { raw: legacy, migrated: false, cleanedUp: false };
  }

  let cleanedUp = false;
  try {
    storage.removeItem(LEGACY_STORAGE_KEY);
    cleanedUp = true;
  } catch {
    // ignore — the copy is already safely in the current key
  }

  return { raw: legacy, migrated: true, cleanedUp };
}

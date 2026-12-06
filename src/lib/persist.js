// Ask the browser to keep this site's storage permanently, so it is not cleared
// automatically when the device runs low on space. Browsers decide on their own:
// Chrome/Edge grant it to sites you use often or installed, Firefox may ask the user,
// Safari grants it mostly to apps added to the Home Screen.

export const persistSupported = () => !!(navigator.storage && navigator.storage.persist);

export async function isPersisted() {
  try {
    return !!(navigator.storage?.persisted && (await navigator.storage.persisted()));
  } catch {
    return false;
  }
}

export async function requestPersist() {
  if (!persistSupported()) return false;
  if (await isPersisted()) return true;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

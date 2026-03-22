const STORAGE_KEY = "case-mapping-selected-task-ids";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getSelectedTaskIds(): string[] {
  if (!isBrowser()) return [];

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function setSelectedTaskIds(ids: string[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
}

export function addSelectedTaskId(id: string) {
  const current = getSelectedTaskIds();
  if (current.includes(id)) return current;

  const next = [...current, id];
  setSelectedTaskIds(next);
  return next;
}

export function removeSelectedTaskId(id: string) {
  const current = getSelectedTaskIds();
  const next = current.filter((taskId) => taskId !== id);
  setSelectedTaskIds(next);
  return next;
}

export function clearSelectedTaskIds() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEY);
}

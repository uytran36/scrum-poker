const DISPLAY_NAME_KEY = "scrumPoker.displayName";
const CLIENT_ID_KEY = "scrumPoker.clientId";

export function getDisplayName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(DISPLAY_NAME_KEY) ?? "";
}

export function setDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DISPLAY_NAME_KEY, name);
}

export function getOrCreateClientId(create: () => string): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(CLIENT_ID_KEY);
  if (existing) return existing;
  const next = create();
  window.localStorage.setItem(CLIENT_ID_KEY, next);
  return next;
}

// Build version injected by Vite. This is metadata only: it must never trigger
// destructive cache, cookie, localStorage, or sessionStorage cleanup.
const APP_VERSION = __APP_VERSION__;
const VERSION_KEY = 'app_version';

type UpdateCallback = () => void;
let pendingUpdate: UpdateCallback | null = null;
let updateCheckTimer: number | null = null;
let versionPollInterval: number | null = null;
let currentFingerprint: string | null = null;
let fingerprintCheckInFlight = false;

const editedControls = new Map<Element, string>();

function controlValue(element: Element): string {
  if (element instanceof HTMLInputElement) {
    if (element.type === 'checkbox' || element.type === 'radio') {
      return element.checked ? 'checked' : 'unchecked';
    }
    if (element.type === 'file') {
      return Array.from(element.files ?? []).map(file => `${file.name}:${file.size}:${file.lastModified}`).join('|');
    }
    return element.value;
  }
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
    return element.value;
  }
  if (element instanceof HTMLElement && element.isContentEditable) {
    return element.innerHTML;
  }
  return '';
}

function rememberControl(element: Element): void {
  if (!editedControls.has(element)) editedControls.set(element, controlValue(element));
}

function trackEditedControls(): void {
  document.addEventListener('focusin', event => {
    const target = event.target;
    if (target instanceof Element && target.matches('input, textarea, select, [contenteditable="true"]')) {
      rememberControl(target);
    }
  }, true);

  const updateDirtyState = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !target.matches('input, textarea, select, [contenteditable="true"]')) return;
    rememberControl(target);
    if (editedControls.get(target) === controlValue(target)) editedControls.delete(target);
  };

  document.addEventListener('input', updateDirtyState, true);
  document.addEventListener('change', updateDirtyState, true);
}

function hasUnsavedChanges(): boolean {
  if (document.querySelector('[data-unsaved-changes="true"], [data-dirty="true"]')) return true;

  for (const [element, originalValue] of editedControls) {
    if (!element.isConnected) {
      editedControls.delete(element);
      continue;
    }
    if (controlValue(element) !== originalValue) return true;
    editedControls.delete(element);
  }
  return false;
}

function applyPendingUpdateWhenSafe(): void {
  if (!pendingUpdate || hasUnsavedChanges()) return;

  const update = pendingUpdate;
  pendingUpdate = null;
  if (updateCheckTimer !== null) {
    window.clearInterval(updateCheckTimer);
    updateCheckTimer = null;
  }
  update();
}

/**
 * Request an update. It applies automatically when no edited form controls
 * are detected; otherwise it waits until the user explicitly chooses to update.
 */
export function requestSafeUpdate(update: UpdateCallback, onDeferred?: () => void): void {
  pendingUpdate = update;

  if (!hasUnsavedChanges()) {
    applyPendingUpdateWhenSafe();
    return;
  }

  onDeferred?.();
  if (updateCheckTimer === null) {
    updateCheckTimer = window.setInterval(applyPendingUpdateWhenSafe, 3000);
  }
}

async function fetchDeployedFingerprint(): Promise<string | null> {
  try {
    const response = await fetch(`/index.html?_version_check=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!response.ok) return null;

    const html = await response.text();
    const assets = html.match(/(?:src|href)="([^"]*\/assets\/[^"]+\.(?:js|css))"/g);
    return assets?.length ? assets.sort().join('|') : null;
  } catch {
    return null;
  }
}

async function checkForNewDeployment(): Promise<void> {
  if (fingerprintCheckInFlight || document.visibilityState !== 'visible') return;
  fingerprintCheckInFlight = true;
  try {
    const latest = await fetchDeployedFingerprint();
    if (!latest) return;

    if (currentFingerprint === null) {
      currentFingerprint = latest;
      return;
    }

    if (latest !== currentFingerprint) {
      currentFingerprint = latest;
      window.dispatchEvent(new CustomEvent('musetera:new-version-detected'));
    }
  } finally {
    fingerprintCheckInFlight = false;
  }
}

/**
 * Kept for backwards compatibility with the app bootstrap.
 * Never clear browser storage, authentication cookies, drafts, or caches.
 */
export async function checkVersionAndCleanup(): Promise<boolean> {
  try {
    localStorage.setItem(VERSION_KEY, APP_VERSION);
  } catch {
    // Storage can be unavailable in private browsing; app startup must continue.
  }
  return false;
}

/** Check for deployments at a measured interval, not every few seconds. */
export function startVersionPolling(intervalMs = 5 * 60 * 1000): void {
  if (versionPollInterval !== null) return;

  trackEditedControls();
  void checkForNewDeployment();
  versionPollInterval = window.setInterval(() => void checkForNewDeployment(), intervalMs);
}

declare const __APP_VERSION__: string;

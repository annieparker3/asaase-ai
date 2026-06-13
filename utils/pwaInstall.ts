export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'earth-pwa-install-dismissed';
const DISMISS_DAYS = 14;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(canInstall: boolean) => void>();

export function isAppInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !(window as Window & { MSStream?: unknown }).MSStream;
}

export function canShowInstallPrompt(): boolean {
  if (isAppInstalled()) return false;
  if (wasDismissedRecently()) return false;
  return true;
}

function wasDismissedRecently(): boolean {
  try {
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (!dismissedAt) return false;
    const elapsed = Date.now() - Number(dismissedAt);
    return elapsed < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function dismissInstallPrompt(): void {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  notifyListeners(false);
}

function notifyListeners(canInstall: boolean): void {
  listeners.forEach(fn => fn(canInstall));
}

export function subscribeInstallAvailability(callback: (canInstall: boolean) => void): () => void {
  listeners.add(callback);
  callback(Boolean(deferredPrompt) && canShowInstallPrompt());
  return () => listeners.delete(callback);
}

export function initPwaInstall(): void {
  if (!canShowInstallPrompt()) return;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyListeners(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyListeners(false);
  });
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';

  await deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notifyListeners(false);

  return outcome;
}

export function getInstallHint(): string {
  if (isIosSafari()) {
    return 'Tap Share, then "Add to Home Screen" to install Earth AI.';
  }
  return 'Install Earth AI for quick access from your home screen or desktop.';
}

export function shouldShowIosHint(): boolean {
  return isIosSafari() && !isAppInstalled() && canShowInstallPrompt();
}

import { registerSW } from 'virtual:pwa-register';

export interface PwaState {
  /** Le contenu est précaché : l'app fonctionne hors connexion. */
  offlineReady: boolean;
  /** Une nouvelle version est installée et attend l'accord de l'utilisateur. */
  needRefresh: boolean;
  /** L'installation sur l'écran d'accueil est proposée par le navigateur. */
  canInstall: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let state: PwaState = { offlineReady: false, needRefresh: false, canInstall: false };
const listeners = new Set<() => void>();
let updateSW: ((reload?: boolean) => Promise<void>) | undefined;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let started = false;

function set(patch: Partial<PwaState>): void {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const getPwaState = (): PwaState => state;

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Applique la mise à jour en attente et recharge la page. */
export async function updateServiceWorker(): Promise<void> {
  await updateSW?.(true);
}

export type ForceUpdateResult = 'reloading' | 'offline' | 'error';

/**
 * Force la mise à jour : vérifie d'abord que le serveur répond (sinon on garde le cache
 * actuel, indispensable hors connexion), puis désinscrit le service worker, vide les caches
 * de l'app et recharge. La progression (IndexedDB) n'est pas touchée.
 */
export async function forceUpdate(): Promise<ForceUpdateResult> {
  try {
    if (!navigator.onLine) return 'offline';
    const res = await fetch(`${import.meta.env.BASE_URL}index.html`, { cache: 'no-store' });
    if (!res.ok) return 'offline';
  } catch {
    return 'offline';
  }
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    location.reload();
    return 'reloading';
  } catch {
    return 'error';
  }
}

/** Déclenche la boîte d'installation native (si disponible). Renvoie true si acceptée. */
export async function install(): Promise<boolean> {
  const ev = deferredPrompt;
  if (!ev) return false;
  deferredPrompt = null;
  set({ canInstall: false });
  await ev.prompt();
  return (await ev.userChoice).outcome === 'accepted';
}

/** À appeler une fois au démarrage (idempotent). */
export function initPwa(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    set({ canInstall: false });
  });

  if ('serviceWorker' in navigator) {
    updateSW = registerSW({
      onOfflineReady: () => set({ offlineReady: true }),
      onNeedRefresh: () => set({ needRefresh: true }),
      onRegisterError: (err) => console.warn('[pwa] enregistrement du service worker impossible', err),
    });
  }
}

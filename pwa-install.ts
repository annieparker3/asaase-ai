import {
  dismissInstallPrompt,
  getInstallHint,
  initPwaInstall,
  promptInstall,
  shouldShowIosHint,
  subscribeInstallAvailability,
} from './utils/pwaInstall';
import './pwa-install.css';

initPwaInstall();

const banner = document.getElementById('pwa-install-banner');
const subtitle = document.getElementById('pwa-install-subtitle');
const installBtn = document.getElementById('pwa-install-btn');
const dismissBtn = document.getElementById('pwa-dismiss-btn');
const heroInstallBtn = document.getElementById('hero-install-btn');

function showBanner(show: boolean): void {
  if (!banner) return;
  banner.classList.toggle('hidden', !show);
}

function setHeroInstallVisible(show: boolean): void {
  heroInstallBtn?.classList.toggle('hidden', !show);
}

function bindHeroInstall(): void {
  if (!heroInstallBtn) return;

  if (shouldShowIosHint()) {
    setHeroInstallVisible(true);
    heroInstallBtn.addEventListener('click', () => {
      if (subtitle) subtitle.textContent = getInstallHint();
      showBanner(true);
      installBtn?.classList.add('hidden');
    });
    return;
  }

  subscribeInstallAvailability(canInstall => setHeroInstallVisible(canInstall));

  heroInstallBtn.addEventListener('click', async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') setHeroInstallVisible(false);
  });
}

function bindStaticBanner(): void {
  if (!banner || !installBtn || !dismissBtn) return;

  if (shouldShowIosHint()) {
    if (subtitle) subtitle.textContent = getInstallHint();
    if (heroInstallBtn) {
      setHeroInstallVisible(true);
    } else {
      showBanner(true);
      installBtn.classList.add('hidden');
    }
    return;
  }

  subscribeInstallAvailability(canInstall => {
    if (canInstall) {
      if (subtitle) subtitle.textContent = getInstallHint();
      if (!heroInstallBtn) {
        showBanner(true);
        installBtn.classList.remove('hidden');
      }
      setHeroInstallVisible(true);
    } else {
      showBanner(false);
      setHeroInstallVisible(false);
    }
  });

  installBtn.addEventListener('click', async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted' || outcome === 'dismissed') {
      showBanner(false);
    }
  });

  dismissBtn.addEventListener('click', () => {
    dismissInstallPrompt();
    showBanner(false);
  });
}

bindHeroInstall();
bindStaticBanner();

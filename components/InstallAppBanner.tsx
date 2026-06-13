import React, { useEffect, useState } from 'react';
import {
  dismissInstallPrompt,
  getInstallHint,
  initPwaInstall,
  isAppInstalled,
  promptInstall,
  shouldShowIosHint,
  subscribeInstallAvailability,
} from '../utils/pwaInstall';

const InstallAppBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    initPwaInstall();

    if (isAppInstalled()) return;

    if (shouldShowIosHint()) {
      setIosHint(true);
      setVisible(true);
      return;
    }

    return subscribeInstallAvailability(canInstall => {
      setVisible(canInstall);
    });
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 z-[100] flex w-[min(calc(100vw-2rem),24rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-gray-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md"
      role="dialog"
      aria-label="Install Earth AI"
    >
      <img src="/earth-ai-logo.png" alt="" className="h-10 w-10 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Install Earth AI</p>
        <p className="text-xs leading-snug text-gray-400">{getInstallHint()}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {!iosHint && (
          <button
            type="button"
            onClick={async () => {
              const outcome = await promptInstall();
              if (outcome !== 'unavailable') setVisible(false);
            }}
            className="rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Install
          </button>
        )}
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => {
            dismissInstallPrompt();
            setVisible(false);
          }}
          className="px-1 text-lg leading-none text-gray-400 hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default InstallAppBanner;

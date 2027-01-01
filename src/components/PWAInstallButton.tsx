import React, {useEffect, useState} from 'react';
import {Download, X} from 'lucide-react';
import {getUIStrings, type Language} from '../game/i18n';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWA';

interface PWAInstallButtonProps {
  variant?: 'header' | 'panel';
  lang: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  lang,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = getUIStrings(lang);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md bg-[#C9963B] text-[#13261E] hover:bg-[#d8a74e] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer'
            : 'w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-md bg-[#11382B] text-[#FAFBF7] hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer'
        }
      >
        <Download className="w-4 h-4" />
        {t.installApp}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'header'
              ? 'inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-medium rounded-md border border-white/25 text-[#FAFBF7] hover:bg-white/10 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer'
              : 'w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-md border border-[#13261E]/20 text-[#13261E] hover:bg-[#13261E]/5 active:scale-[0.98] transition-all cursor-pointer'
          }
        >
          <Download className="w-4 h-4" />
          {t.installOnIOS}
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.iosGuideTitle}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl bg-[#FAFBF7] p-6 shadow-xl border border-[#13261E]/15 text-[#13261E]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg font-bold">{t.iosGuideTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.close}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-[#13261E]/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#13261E]/80 leading-relaxed space-y-1.5">
                <span className="block">{t.iosStep1}</span>
                <span className="block">{t.iosStep2}</span>
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-[#11382B] py-2.5 text-sm font-medium text-[#FAFBF7] hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC<{lang: Language}> = ({lang}) => {
  const isOnline = useOnlineStatus();
  const t = getUIStrings(lang);
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 rounded-md bg-[#13261E] border border-[#C9963B]/60 px-3.5 py-2 text-xs font-medium text-[#FAFBF7] shadow-lg"
    >
      {t.offlineBannerText}
    </div>
  );
};

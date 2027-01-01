import React, {useEffect} from 'react';
import {X} from 'lucide-react';
import {getUIStrings, type Language} from '../game/i18n';

interface RulesModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({isOpen, lang, onClose}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const t = getUIStrings(lang);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.rulesTitle}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-lg bg-[#FAFBF7] border-t-2 sm:border-2 border-[#13261E] shadow-2xl overflow-hidden text-[#13261E]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#11382B] text-[#FAFBF7] flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{t.rulesTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto touch-scroll space-y-4 text-sm text-[#13261E]/85 leading-relaxed">
          <section>
            <h4 className="font-display font-bold text-[#13261E] mb-1">{t.rulesUndoTitle}</h4>
            <p>{t.rulesUndoBody}</p>
          </section>

          <section>
            <h4 className="font-display font-bold text-[#13261E] mb-1">{t.rulesCoreTitle}</h4>
            <ul className="list-disc pl-5 space-y-1.5">
              {t.rulesBullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h4 className="font-display font-bold text-[#13261E] mb-1">{t.rulesOfflineTitle}</h4>
            <p>{t.rulesOfflineBody}</p>
          </section>
        </div>

        <div className="px-5 py-3 bg-[#E8F0E3]/50 border-t border-[#13261E]/12 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};

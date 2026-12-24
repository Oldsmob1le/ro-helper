import { useEffect, useState } from 'react';
import { serverMeta } from '../data';
import { usePlatform } from '../platform/PlatformContext';
import { OrganizationChoice } from './OrganizationChoice';
import { type Profile } from './profile';
import { ResizeEdges } from './ResizeEdges';
import { ServerChoice } from './ServerChoice';

/**
 * First launch (and «Сменить»): server and faction choice only.
 */
export function Onboarding({
  initial,
  mode,
  onDone,
  onCancel,
  onCapturing,
}: {
  initial: Profile;
  mode: 'first' | 'settings';
  onDone: (profile: Profile) => void;
  onCancel?: () => void;
  onCapturing: (capturing: boolean) => void;
}) {
  const platform = usePlatform();
  const [step, setStep] = useState<1 | 2>(1);
  const [draft, setDraft] = useState<Profile>(initial);
  const pack = serverMeta(draft.server);

  useEffect(() => {
    onCapturing(false);
    return () => onCapturing(false);
  }, [onCapturing]);

  // Esc leaves the settings without saving.
  useEffect(() => {
    if (mode !== 'settings' || !onCancel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onCancel]);

  return (
    <div className="shell">
      {platform.kind === 'tauri' && <ResizeEdges />}
      <div className="overlay glass onboarding">
        <div className="ob__head" data-tauri-drag-region>
          <span className="brand" data-tauri-drag-region>
            {mode === 'first' ? 'Помощник' : 'Настройки'}
          </span>
          <span className="sp" data-tauri-drag-region />
          <span className="muted" data-tauri-drag-region>
            Шаг {step} из 2
          </span>
        </div>
        <div className="ob__progress" aria-hidden="true">
          <span className="on" />
          <span className={step === 2 ? 'on' : undefined} />
        </div>

        <div className="ob__body">
          {step === 1 ? (
            <>
              <h2 className="ob__title">Выберите сервер</h2>
              <p className="ob__sub">Законы и правила берутся из законодательной базы выбранного сервера.</p>
              <ServerChoice
                value={draft.server}
                onPick={(id) =>
                  setDraft((d) => {
                    const keep = serverMeta(id).organizations.some((o) => o.id === d.organization);
                    return { ...d, server: id, organization: keep ? d.organization : 'none' };
                  })
                }
              />
            </>
          ) : (
            <>
              <h2 className="ob__title">Ваша фракция</h2>
              <p className="ob__sub">ИИ будет разбирать ситуации с вашей позиции, а законы и устав фракции пойдут первыми в поиске.</p>
              <OrganizationChoice
                pack={pack}
                value={draft.organization}
                onPick={(id) => setDraft((d) => ({ ...d, organization: id }))}
              />
            </>
          )}
        </div>

        <div className="ob__foot">
          {step === 2 && (
            <button className="btn btn--ghost" type="button" onClick={() => setStep(1)}>
              Назад
            </button>
          )}
          {mode === 'settings' && onCancel && (
            <button className="btn btn--ghost" type="button" onClick={onCancel}>
              Отмена
            </button>
          )}
          <span className="sp" />
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => (step === 1 ? setStep(2) : onDone(draft))}
          >
            {step === 1 ? 'Далее' : mode === 'settings' ? 'Сохранить' : 'Готово'}
          </button>
        </div>
      </div>
    </div>
  );
}

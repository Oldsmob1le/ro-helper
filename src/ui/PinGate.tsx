import { useCallback, useEffect, useState, type ReactNode } from 'react';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

interface PinGateProps {
  pin: string;
  onUnlock?: (pin: string) => void;
  children: ReactNode;
}

/**
 * Simple local PIN lock shown before the main interface opens.
 * Supports typing digits directly on the keyboard or clicking the pad.
 */
export function PinGate({ pin, onUnlock, children }: PinGateProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  const submit = useCallback(
    (candidate: string) => {
      if (candidate === pin) {
        setError(null);
        onUnlock?.(candidate);
        setUnlocked(true);
      } else {
        setError('Неверный PIN-код');
        setShake((n) => n + 1);
        setValue('');
      }
    },
    [pin],
  );

  const pushDigit = useCallback(
    (digit: string) => {
      if (unlocked || !/^\d$/.test(digit)) return;
      setError(null);
      setValue((prev) => {
        if (prev.length >= pin.length) return prev;
        const next = prev + digit;
        if (next.length === pin.length) {
          queueMicrotask(() => submit(next));
        }
        return next;
      });
    },
    [unlocked, pin.length, submit],
  );

  const popDigit = useCallback(() => {
    setError(null);
    setValue((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (unlocked) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        pushDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        popDigit();
      } else if (event.key === 'Enter' && value.length > 0) {
        event.preventDefault();
        submit(value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlocked, pushDigit, popDigit, submit, value]);

  if (unlocked) return <>{children}</>;

  return (
    <div className="pin-gate" role="dialog" aria-modal="true" aria-label="Вход по PIN-коду" data-tauri-drag-region>
      <div className="pin-gate__card" key={shake > 0 ? `s-${shake}` : 'init'} data-shake={shake > 0 ? 'true' : undefined}>
        <div className="pin-gate__badge">Помощник</div>
        <h1 className="pin-gate__title">Введите PIN-код</h1>
        <p className="pin-gate__sub">Доступ к оверлею и ИИ-разбору защищён кодом</p>

        <div className="pin-gate__dots" aria-label={`Введено ${value.length} из ${pin.length} цифр`}>
          {Array.from({ length: pin.length }, (_, i) => (
            <span
              key={i}
              className={`pin-gate__dot${i < value.length ? ' pin-gate__dot--filled' : ''}${error ? ' pin-gate__dot--error' : ''}`}
            />
          ))}
        </div>

        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          aria-label="PIN-код"
          className="pin-gate__sr"
          value={value}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, pin.length);
            setError(null);
            setValue(digits);
            if (digits.length === pin.length) submit(digits);
          }}
          autoFocus
        />

        <div className="pin-gate__error" role="alert" aria-live="polite">
          {error ?? '\u00A0'}
        </div>

        <div className="pin-gate__pad">
          {KEYS.map((key, idx) =>
            key === '' ? (
              <span key={idx} className="pin-gate__spacer" aria-hidden="true" />
            ) : key === '⌫' ? (
              <button
                key={key}
                type="button"
                className="pin-gate__key pin-gate__key--fn"
                aria-label="Стереть цифру"
                onClick={popDigit}
              >
                {key}
              </button>
            ) : (
              <button
                key={key}
                type="button"
                className="pin-gate__key"
                onClick={() => pushDigit(key)}
              >
                {key}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

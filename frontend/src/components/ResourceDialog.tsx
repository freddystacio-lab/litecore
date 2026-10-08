import { X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useUnsavedChangesContext } from './UnsavedChangesProvider';

type ResourceDialogProps = {
  children: ReactNode;
  footer?: ReactNode;
  isClosing?: boolean;
  onClose: () => void;
  subtitle?: string;
  title: string;
};

type DialogPresence<T> =
  | {
      phase: 'closing' | 'open';
      value: T;
    }
  | null;

const dialogExitDurationMs = 240;

export function useDialogPresence<T>() {
  const [presence, setPresence] = useState<DialogPresence<T>>(null);
  const presenceRef = useRef<DialogPresence<T>>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    presenceRef.current = presence;
  }, [presence]);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const open = useCallback(
    (value: T) => {
      clearCloseTimer();
      const nextPresence: DialogPresence<T> = { phase: 'open', value };
      presenceRef.current = nextPresence;
      setPresence(nextPresence);
    },
    [clearCloseTimer],
  );

  const close = useCallback(() => {
    const currentPresence = presenceRef.current;

    if (!currentPresence || currentPresence.phase === 'closing') {
      return;
    }

    const exitDelay = getDialogExitDelay();

    if (exitDelay === 0) {
      presenceRef.current = null;
      setPresence(null);
      return;
    }

    const closingPresence: DialogPresence<T> = {
      ...currentPresence,
      phase: 'closing',
    };
    presenceRef.current = closingPresence;
    setPresence(closingPresence);

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      presenceRef.current = null;
      setPresence(null);
    }, exitDelay);
  }, []);

  const forceClose = useCallback(() => {
    clearCloseTimer();
    presenceRef.current = null;
    setPresence(null);
  }, [clearCloseTimer]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  return {
    close,
    forceClose,
    isClosing: presence?.phase === 'closing',
    open,
    value: presence?.value ?? null,
  };
}

export function ResourceDialog({
  children,
  footer,
  isClosing = false,
  onClose,
  subtitle,
  title,
}: ResourceDialogProps) {
  const titleId = useId();
  const subtitleId = subtitle ? `${titleId}-subtitle` : undefined;
  const { confirmDiscard } = useUnsavedChangesContext();
  const requestClose = useCallback(() => {
    if (confirmDiscard()) {
      onClose();
    }
  }, [confirmDiscard, onClose]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [requestClose]);

  return (
    <div
      className={`modal-backdrop ${isClosing ? 'modal-backdrop--closing' : ''}`}
      role="presentation"
      onMouseDown={requestClose}
    >
      <section
        aria-describedby={subtitleId}
        aria-labelledby={titleId}
        aria-modal="true"
        className="modal"
        role="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle ? <p id={subtitleId}>{subtitle}</p> : null}
          </div>
          <button
            aria-label="Cerrar"
            className="icon-button"
            title="Cerrar"
            type="button"
            onClick={requestClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="modal__body">{children}</div>

        {footer ? <footer className="modal__footer">{footer}</footer> : null}
      </section>
    </div>
  );
}

function getDialogExitDelay() {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 0;
  }

  return dialogExitDurationMs;
}

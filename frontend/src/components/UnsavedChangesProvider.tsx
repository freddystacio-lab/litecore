import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const discardMessage =
  'Tienes cambios sin guardar. Si continuas, perderas esos cambios.';

type UnsavedChangesContextValue = {
  confirmDiscard: () => boolean;
  hasUnsavedChanges: boolean;
  setDirty: (id: string, isDirty: boolean) => void;
};

const UnsavedChangesContext = createContext<
  UnsavedChangesContextValue | undefined
>(undefined);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(() => new Set());
  const hasUnsavedChanges = dirtyIds.size > 0;

  const setDirty = useCallback((id: string, isDirty: boolean) => {
    setDirtyIds((current) => {
      if (current.has(id) === isDirty) {
        return current;
      }

      const next = new Set(current);

      if (isDirty) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  }, []);

  const confirmDiscard = useCallback(
    () => !hasUnsavedChanges || window.confirm(discardMessage),
    [hasUnsavedChanges],
  );

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const value = useMemo(
    () => ({ confirmDiscard, hasUnsavedChanges, setDirty }),
    [confirmDiscard, hasUnsavedChanges, setDirty],
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
    </UnsavedChangesContext.Provider>
  );
}

export function useUnsavedChanges(isDirty = false) {
  const context = useUnsavedChangesContext();
  const id = useId();

  useEffect(() => {
    context.setDirty(id, isDirty);
    return () => context.setDirty(id, false);
  }, [context, id, isDirty]);

  return context;
}

export function useUnsavedChangesContext() {
  const context = useContext(UnsavedChangesContext);

  if (!context) {
    throw new Error(
      'useUnsavedChangesContext must be used within UnsavedChangesProvider.',
    );
  }

  return context;
}

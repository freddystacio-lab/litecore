import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { getHealth } from '../api/vetlite-api';

export function ServiceAvailabilityBanner() {
  const queryClient = useQueryClient();
  const hadFailure = useRef(false);
  const healthQuery = useQuery({
    queryFn: getHealth,
    queryKey: ['service-availability'],
    refetchInterval: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (healthQuery.isError) {
      hadFailure.current = true;
      return;
    }

    if (!healthQuery.isSuccess || !hadFailure.current) {
      return;
    }

    hadFailure.current = false;
    void refetchActiveQueries();
  }, [healthQuery.isError, healthQuery.isSuccess]);

  async function refetchActiveQueries() {
    await queryClient.refetchQueries({
      predicate: (query) => query.queryKey[0] !== 'service-availability',
      type: 'active',
    });
  }

  async function handleRetry() {
    const result = await healthQuery.refetch();

    if (!result.isSuccess) {
      return;
    }

    hadFailure.current = false;
    await refetchActiveQueries();
  }

  if (!healthQuery.isError) {
    return null;
  }

  return (
    <div className="service-banner" role="alert">
      <AlertTriangle size={18} aria-hidden="true" />
      <span>
        No pudimos conectar con el servicio. Algunas acciones no estaran
        disponibles.
      </span>
      <button
        className="button button--secondary"
        type="button"
        disabled={healthQuery.isFetching}
        onClick={() => void handleRetry()}
      >
        <RefreshCw
          className={healthQuery.isFetching ? 'spin' : undefined}
          size={16}
          aria-hidden="true"
        />
        Reintentar
      </button>
    </div>
  );
}

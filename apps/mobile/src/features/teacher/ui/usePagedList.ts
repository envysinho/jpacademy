/**
 * Carga incremental («Cargar más») de los listados del portal docente.
 *
 * Puerto sustituible: `fetchDemoPage` entrega bloques desde los datos simulados en memoria con
 * una latencia breve, para que existan los estados de carga y error. En diciembre se reemplaza
 * por la paginación por cursor del API sin cambiar la interfaz: las pantallas solo ven
 * `visible`, `shown`, `total`, `loading`, `error`, `hasMore` y `loadMore`.
 *
 * - Los bloques se agregan (nunca sustituyen a los anteriores) y no se duplican.
 * - Una sola solicitud a la vez.
 * - `resetKey` (búsqueda + filtro) reinicia al primer bloque; el número de registros cargados
 *   se conserva al volver de un detalle (`usePersistentState`).
 */
import { useCallback, useRef, useState } from 'react';

import { usePersistentState } from './moduleState';

const DEMO_LATENCY_MS = 280;

export type PageRequest<T> = { items: readonly T[]; limit: number; offset: number };

/** Adaptador demo: un bloque desde memoria. */
export function fetchDemoPage<T>({ items, limit, offset }: PageRequest<T>): Promise<T[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(items.slice(offset, offset + limit)), DEMO_LATENCY_MS);
  });
}

export function usePagedList<T>({
  items,
  pageSize,
  resetKey,
  stateKey,
}: {
  items: readonly T[];
  pageSize: number;
  /** Cambia con la búsqueda y los filtros. */
  resetKey: string;
  /** Clave de estado persistente (p. ej. `evaluations.list`). */
  stateKey: string;
}) {
  const [paging, setPaging] = usePersistentState(`${stateKey}.paging`, {
    count: pageSize,
    resetKey,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const count = paging.resetKey === resetKey ? paging.count : pageSize;
  const total = items.length;
  const shown = Math.min(count, total);

  const loadMore = useCallback(async () => {
    if (busy.current || shown >= total) return;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const page = await fetchDemoPage({ items, limit: pageSize, offset: shown });
      setPaging({ count: shown + page.length, resetKey });
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [items, pageSize, resetKey, setPaging, shown, total]);

  return {
    error,
    hasMore: shown < total,
    loadMore,
    loading,
    shown,
    total,
    visible: items.slice(0, shown),
  };
}

export type PagedList<T> = ReturnType<typeof usePagedList<T>>;

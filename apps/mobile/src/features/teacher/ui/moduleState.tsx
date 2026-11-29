/**
 * Estado de interfaz que sobrevive a la navegación dentro del portal docente: búsqueda, filtro,
 * modo de vista, bloques cargados y posición de scroll de cada listado. Al volver de un detalle
 * (o de otro módulo) el listado se monta de nuevo y recupera lo que tenía.
 *
 * Es solo memoria de la sesión visual: no se persiste en el dispositivo ni se envía a ningún
 * servicio. Al elegir un módulo desde el sidebar se reinicia su estado (entrada nueva).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { FlatList, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type { TeacherSection } from './navigation';

type Store = Map<string, unknown>;

const Context = createContext<Store | null>(null);

export function ModuleStateProvider({ children }: { children: ReactNode }) {
  const [store] = useState<Store>(() => new Map());
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('ModuleStateProvider no está montado');
  return store;
}

/** Como `useState`, pero el valor queda guardado bajo `key` (p. ej. `students.search`). */
export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const store = useStore();
  const [value, setValue] = useState<T>(() => {
    if (store.has(key)) return store.get(key) as T;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  const set = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
        store.set(key, resolved);
        return resolved;
      });
    },
    [key, store],
  );
  return [value, set] as const;
}

/**
 * Borra el estado guardado de un módulo (entrada nueva desde el sidebar). Acepta también las
 * secciones de otros portales que reutilizan este proveedor (p. ej. el de administrador).
 */
export function useResetModuleState() {
  const store = useStore();
  return useCallback(
    (section: TeacherSection | (string & {})) => {
      [...store.keys()]
        .filter((key) => key.startsWith(`${section}.`))
        .forEach((key) => store.delete(key));
    },
    [store],
  );
}

/**
 * Guarda y restaura la posición de scroll de un `FlatList`. La restauración espera a que el
 * contenido sea lo bastante alto (los bloques cargados se recuperan a la vez). Con `resetKey`
 * (búsqueda + filtro), al cambiar la clave la posición vuelve al principio.
 */
export function useScrollMemory<T>(key: string, resetKey?: string) {
  const store = useStore();
  const ref = useRef<FlatList<T>>(null);
  const restored = useRef(false);
  const storeKey = `${key}.scroll`;
  const resetStoreKey = `${key}.scrollReset`;

  // Clave distinta a la guardada: la posición anterior ya no aplica.
  useEffect(() => {
    if (resetKey === undefined) return;
    const saved = store.get(resetStoreKey);
    store.set(resetStoreKey, resetKey);
    if (saved === undefined || saved === resetKey) return;
    store.set(storeKey, 0);
    ref.current?.scrollToOffset({ animated: false, offset: 0 });
  }, [resetKey, resetStoreKey, store, storeKey]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      store.set(storeKey, event.nativeEvent.contentOffset.y);
    },
    [store, storeKey],
  );

  const onContentSizeChange = useCallback(
    (_width: number, height: number) => {
      if (restored.current) return;
      const offset = (store.get(storeKey) as number | undefined) ?? 0;
      if (offset <= 0) {
        restored.current = true;
        return;
      }
      if (height < offset) return;
      restored.current = true;
      ref.current?.scrollToOffset({ animated: false, offset });
    },
    [store, storeKey],
  );

  return { onContentSizeChange, onScroll, ref, scrollEventThrottle: 100 } as const;
}

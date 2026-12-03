import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { InventoryFilters } from '../types/inventory';

const empty: InventoryFilters = {};

type FiltersSlice = {
  draft: InventoryFilters;
  applied: InventoryFilters;
  setDraft: (patch: Partial<InventoryFilters>) => void;
  setDraftField: <K extends keyof InventoryFilters>(
    key: K,
    val: InventoryFilters[K],
  ) => void;
  /** Aplica o rascunho; devolve a mensagem de erro se as datas forem inválidas. */
  applyDraft: () => string | null;
  reset: () => void;
  activeCount: number;
};

const PERIODOS: [string, keyof InventoryFilters, keyof InventoryFilters][] = [
  ['fabricação', 'dataFabricacaoInicio', 'dataFabricacaoFim'],
  ['validade', 'dataValidadeInicio', 'dataValidadeFim'],
];

/** Mesma regra do site: remove vazios e exige data final ≥ inicial. */
export function validarFiltros(f: InventoryFilters): { filtros: InventoryFilters; erro: string | null } {
  for (const [rotulo, inicio, fim] of PERIODOS) {
    const a = f[inicio];
    const b = f[fim];
    if (a && b && a > b) {
      return { filtros: f, erro: `Em ${rotulo}, a data final deve ser igual ou posterior à inicial.` };
    }
  }
  const filtros = Object.fromEntries(
    Object.entries(f).flatMap(([k, v]) => (typeof v === 'string' && v.trim() ? [[k, v.trim()]] : [])),
  ) as InventoryFilters;
  return { filtros, erro: null };
}

type Value = {
  /** Aba Início (dashboard) */
  dashboard: FiltersSlice;
  /** Aba Inventário — independente da aba Início */
  inventoryTab: FiltersSlice;
};

const Ctx = createContext<Value | undefined>(undefined);

function useSliceState(): FiltersSlice {
  const [draft, setDraftState] = useState<InventoryFilters>(empty);
  const [applied, setApplied] = useState<InventoryFilters>(empty);

  const setDraft = useCallback((patch: Partial<InventoryFilters>) => {
    setDraftState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setDraftField = useCallback(
    <K extends keyof InventoryFilters>(key: K, val: InventoryFilters[K]) => {
      setDraftState((prev) => ({ ...prev, [key]: val }));
    },
    [],
  );

  const applyDraft = useCallback(() => {
    const { filtros, erro } = validarFiltros(draft);
    if (!erro) setApplied(filtros);
    return erro;
  }, [draft]);

  const reset = useCallback(() => {
    setDraftState(empty);
    setApplied(empty);
  }, []);

  const activeCount = Object.keys(applied).length;

  return useMemo(
    () => ({
      draft,
      applied,
      setDraft,
      setDraftField,
      applyDraft,
      reset,
      activeCount,
    }),
    [draft, applied, setDraft, setDraftField, applyDraft, reset, activeCount],
  );
}

export function InventoryFiltersProvider({
  children,
}: {
  children: ReactNode;
}) {
  const dashboard = useSliceState();
  const inventoryTab = useSliceState();

  const value = useMemo(
    () => ({
      dashboard,
      inventoryTab,
    }),
    [dashboard, inventoryTab],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDashboardFilters() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDashboardFilters requires InventoryFiltersProvider');
  return v.dashboard;
}

export function useInventoryTabFilters() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useInventoryTabFilters requires InventoryFiltersProvider');
  return v.inventoryTab;
}

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { fetchDashboard, fetchEstoqueOperador, fetchProdutos } from '../services/api';
import type { InventoryFilters, InventoryItem } from '../types/inventory';

/** Mesmo intervalo do site. */
const ATUALIZACAO_MS = 60_000;

/** Painel de gestão (Administrador / Gerente). */
export function useDashboard(filters: InventoryFilters) {
  const { user, sessionReady, isGestao } = useAuth();
  return useQuery({
    queryKey: ['dashboard', user?.id, filters],
    queryFn: ({ signal }) => fetchDashboard(filters, signal),
    enabled: sessionReady && isGestao,
    refetchInterval: ATUALIZACAO_MS,
    staleTime: 30_000,
  });
}

/**
 * Lista de estoque da aba Inventário.
 * Gestão: inventário FEFO do painel (com todos os filtros no servidor).
 * Operador: consulta de pacotes, como no site.
 */
export function useInventory(filters: InventoryFilters) {
  const { user, sessionReady, isGestao } = useAuth();
  return useQuery<InventoryItem[]>({
    queryKey: ['inventario', user?.id, isGestao, filters],
    queryFn: async ({ signal }) =>
      isGestao ? (await fetchDashboard(filters, signal)).items : fetchEstoqueOperador(filters, signal),
    enabled: sessionReady && !!user,
    refetchInterval: ATUALIZACAO_MS,
    staleTime: 30_000,
  });
}

export function useProdutos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['produtos', user?.id],
    queryFn: fetchProdutos,
    enabled: !!user,
    staleTime: 5 * 60_000,
    retry: 2,
  });
}

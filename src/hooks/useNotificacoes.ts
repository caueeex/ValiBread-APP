import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { fetchNotificacoes } from '../services/api';

/** Mesmo intervalo do site. */
const ATUALIZACAO_MS = 60_000;

/**
 * Alertas calculados na hora pelo servidor (GET /api/notificacoes), como no site.
 * Os números batem com os cards "A vencer" e "Vencidos" do dashboard.
 * `todas = false`: os 30 primeiros (card do dashboard, popup e contador da aba).
 * `todas = true`: a lista inteira (tela de Alertas).
 */
export function useNotificacoes(todas = false) {
  const { user, sessionReady, isGestao } = useAuth();
  return useQuery({
    queryKey: ['notificacoes', user?.id, todas ? 'todas' : 'resumo'],
    queryFn: ({ signal }) => fetchNotificacoes(todas, signal),
    enabled: sessionReady && isGestao,
    refetchInterval: ATUALIZACAO_MS,
    staleTime: 30_000,
  });
}

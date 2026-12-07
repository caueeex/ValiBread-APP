import { useEffect, useState } from 'react';
import { useNotificacoes } from './useNotificacoes';

/** Popup já exibido nesta execução do app (equivale ao sessionStorage do site). */
let popupExibidoNestaSessao = false;

/**
 * Popup de validade do dashboard, como no site: usa os mesmos alertas calculados
 * na hora (lotes vencidos e lotes que vencem em até 7 dias) e aparece 1x por sessão.
 */
export function useExpiryAlerts() {
  const { data } = useNotificacoes();
  const [visible, setVisible] = useState(false);

  const alertas = (data?.notificacoes ?? []).filter((n) => n.tipo === 'vencido' || n.tipo === 'vencendo');

  useEffect(() => {
    if (!alertas.length || popupExibidoNestaSessao) return;
    popupExibidoNestaSessao = true;
    setVisible(true);
  }, [alertas.length]);

  return { alertas, resumo: data?.resumo, visible, close: () => setVisible(false) };
}

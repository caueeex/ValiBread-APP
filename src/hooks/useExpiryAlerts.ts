import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { checkVencimentosDiario, fetchAlertasVencimentoHoje } from '../services/api';
import type { ApiAlerta } from '../types/api';
import { todayBrasilia } from '../utils/date';

const ULTIMA_VERIFICACAO = '@tres_irmaos/ultima_verificacao_vencimento';

/** Popup já exibido nesta execução do app (equivale ao sessionStorage do site). */
let popupExibidoNestaSessao = false;

/**
 * Aviso diário de lotes que vencem em até 7 dias (mesmo fluxo do site):
 * 1x por dia dispara a verificação no servidor; o popup aparece 1x por sessão.
 */
export function useExpiryAlerts() {
  const { user, isGestao } = useAuth();
  const [alertas, setAlertas] = useState<ApiAlerta[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user || !isGestao) return;
    let cancelado = false;
    (async () => {
      try {
        const hoje = todayBrasilia();
        const chave = `${ULTIMA_VERIFICACAO}:${user.id}`;
        if ((await AsyncStorage.getItem(chave)) !== hoje) {
          await checkVencimentosDiario();
          await AsyncStorage.setItem(chave, hoje);
        }
        const deHoje = await fetchAlertasVencimentoHoje();
        if (cancelado) return;
        setAlertas(deHoje);
        if (deHoje.length > 0 && !popupExibidoNestaSessao) {
          popupExibidoNestaSessao = true;
          setVisible(true);
        }
      } catch {
        /* aviso é complementar: falhas não bloqueiam o painel */
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [user, isGestao]);

  return { alertas, visible, close: () => setVisible(false) };
}

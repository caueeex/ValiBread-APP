import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

// Os alertas são calculados na hora pelo servidor. Quais já foram lidos fica
// guardado no aparelho, separado por usuário (como o site faz no navegador).
const chaveArmazenamento = (idUsuario: number) => `@tres_irmaos/notificacoes-lidas:${idUsuario}`;
const VAZIO: ReadonlySet<string> = new Set();

async function lerIdsLidos(idUsuario: number): Promise<Set<string>> {
  try {
    const valor: unknown = JSON.parse((await AsyncStorage.getItem(chaveArmazenamento(idUsuario))) ?? '[]');
    return new Set(Array.isArray(valor) ? valor.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

/**
 * Estado de lido/não lido dos alertas, compartilhado entre a aba (contador)
 * e a tela de Alertas.
 */
export function useNotificacoesLidas() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['notificacoes-lidas', user?.id];

  const { data: lidos = VAZIO } = useQuery({
    queryKey,
    queryFn: () => lerIdsLidos(user!.id),
    enabled: !!user,
    staleTime: Infinity,
  });

  /**
   * Marca `ids` como lidos. Guarda só os que ainda existem em `idsAtuais`,
   * para a lista não crescer sem parar quando os alertas somem.
   */
  const marcarLidos = useCallback(
    (ids: string[], idsAtuais: string[]) => {
      if (!user) return;
      const chave = ['notificacoes-lidas', user.id];
      const novos = new Set(queryClient.getQueryData<Set<string>>(chave) ?? []);
      ids.forEach((id) => novos.add(id));
      const salvos = new Set(idsAtuais.filter((id) => novos.has(id)));
      queryClient.setQueryData(chave, salvos);
      AsyncStorage.setItem(chaveArmazenamento(user.id), JSON.stringify([...salvos])).catch(() => {
        /* sem armazenamento: a leitura vale só nesta execução */
      });
    },
    [user, queryClient],
  );

  return { lidos, marcarLidos };
}

import { Text, View } from 'react-native';
import { useTheme, type DefaultTheme } from 'styled-components/native';
import type { ApiNotificacao } from '../types/api';
import { formatDisplayDate, tempoRelativo } from '../utils/date';
import { plural } from '../utils/format';
import { validityLabel } from '../utils/validity';
import { ValidityBadge } from './ValidityBadge';

/** Mesmas cores do site: vencido, vence em até 3 dias, a vencer, leitor, cadastro, estoque baixo. */
function corDoPonto(t: DefaultTheme, item: ApiNotificacao): string {
  if (item.tipo === 'vencido') return t.colors.danger;
  if (item.tipo === 'vencendo') return (item.dias ?? 99) <= 3 ? '#F97316' : t.colors.warning;
  if (item.tipo === 'leitor') return '#0EA5E9';
  if (item.tipo === 'cadastro') return '#10B981';
  return '#78716C';
}

export const alertaDeValidade = (item: ApiNotificacao) => item.tipo === 'vencido' || item.tipo === 'vencendo';

type ItemProps = {
  item: ApiNotificacao;
  /** Tela de Alertas: mostra a validade do lote e a quantidade de pacotes. */
  detalhado?: boolean;
};

export function NotificationItem({ item, detalhado = false }: ItemProps) {
  const t = useTheme();
  const quando =
    detalhado && item.data_validade
      ? `Validade ${formatDisplayDate(item.data_validade)}`
      : tempoRelativo(item.data);
  const prazo = item.dias !== undefined ? validityLabel(item.dias) : '';

  return (
    <View
      style={{ flexDirection: 'row', gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: t.colors.border }}
      accessible
      accessibilityLabel={[item.titulo, item.descricao, prazo].filter(Boolean).join('. ')}
    >
      <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: corDoPonto(t, item) }} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14, flex: 1 }}>{item.titulo}</Text>
          {quando ? <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>{quando}</Text> : null}
        </View>
        <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>{item.descricao}</Text>
        {item.dias !== undefined || (detalhado && item.pacotes !== undefined) ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {item.dias !== undefined ? <ValidityBadge daysLeft={item.dias} /> : null}
            {detalhado && item.pacotes !== undefined ? (
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{plural(item.pacotes, 'pacote', 'pacotes')}</Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

type ListProps = {
  itens: ApiNotificacao[];
  limite?: number;
  detalhado?: boolean;
  vazio?: string;
};

/** Lista de alertas na ordem do servidor (mais urgente primeiro). */
export function NotificationList({ itens, limite, detalhado, vazio }: ListProps) {
  const t = useTheme();
  const lista = limite ? itens.slice(0, limite) : itens;

  if (lista.length === 0) {
    return (
      <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>
        {vazio ?? 'Nenhum alerta no momento. Quando houver novos alertas, eles aparecerão aqui.'}
      </Text>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {lista.map((item) => (
        <NotificationItem key={item.id} item={item} detalhado={detalhado} />
      ))}
    </View>
  );
}

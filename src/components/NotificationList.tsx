import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  /** undefined = sem controle de leitura (card do dashboard). */
  lida?: boolean;
  onMarcarLida?: () => void;
};

export function NotificationItem({ item, detalhado = false, lida, onMarcarLida }: ItemProps) {
  const t = useTheme();
  const quando =
    detalhado && item.data_validade
      ? `Validade ${formatDisplayDate(item.data_validade)}`
      : tempoRelativo(item.data);
  const prazo = item.dias !== undefined ? validityLabel(item.dias) : '';

  return (
    <View
      accessible={lida !== false}
      accessibilityLabel={[lida === false ? 'Não lida' : null, item.titulo, item.descricao, prazo].filter(Boolean).join('. ')}
      style={{
        flexDirection: 'row',
        gap: 10,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: t.colors.border,
        opacity: lida ? 0.65 : 1,
      }}
    >
      <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: corDoPonto(t, item) }} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14, flexShrink: 1 }}>{item.titulo}</Text>
            {lida === false ? (
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.primary }} />
            ) : null}
          </View>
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
        {lida === false && onMarcarLida ? (
          <Pressable
            onPress={onMarcarLida}
            accessibilityRole="button"
            accessibilityLabel={`Marcar como lida: ${item.titulo}`}
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 2 }}
          >
            <Ionicons name="checkmark" size={14} color={t.colors.primary} />
            <Text style={{ color: t.colors.primary, fontSize: 12, fontWeight: '700' }}>Marcar como lida</Text>
          </Pressable>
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
  /** Ids já lidos. Sem ele, a lista não mostra o estado de leitura. */
  lidos?: ReadonlySet<string>;
  onMarcarLida?: (id: string) => void;
};

/** Lista de alertas na ordem do servidor (mais urgente primeiro). */
export function NotificationList({ itens, limite, detalhado, vazio, lidos, onMarcarLida }: ListProps) {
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
        <NotificationItem
          key={item.id}
          item={item}
          detalhado={detalhado}
          lida={lidos ? lidos.has(item.id) : undefined}
          onMarcarLida={onMarcarLida ? () => onMarcarLida(item.id) : undefined}
        />
      ))}
    </View>
  );
}

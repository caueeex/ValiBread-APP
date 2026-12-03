import { Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import type { ApiAlerta } from '../types/api';
import { daysFromToday, formatDateTime } from '../utils/date';
import { validityLabel } from '../utils/validity';
import { ValidityBadge } from './ValidityBadge';

const TIPOS: Record<string, string> = {
  VENCIMENTO_PROXIMO: 'Vencimento próximo',
  VALIDADE: 'Validade',
  ESTOQUE_BAIXO: 'Estoque baixo',
  ETIQUETA_INATIVA: 'Etiqueta RFID inativa',
};

export const alertaDeValidade = (tipo?: string) => tipo === 'VALIDADE' || tipo === 'VENCIMENTO_PROXIMO';

export function formatarTipoAlerta(tipo?: string): string {
  if (tipo && TIPOS[tipo]) return TIPOS[tipo];
  const t = (tipo || 'Alerta').replace(/_/g, ' ').toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

type Agrupado = ApiAlerta & { registros: number; dias: number | null };

/** Agrupa por lote e ordena por gravidade (vencido → hoje → próximo → sem data), como no site. */
export function agruparAlertas(alertas: ApiAlerta[]): Agrupado[] {
  const grupos = new Map<string, Agrupado>();
  for (const a of alertas) {
    const chave = a.lote?.id_lote ? `lote-${a.lote.id_lote}` : `alerta-${a.id_alerta}`;
    const atual = grupos.get(chave);
    const dias = daysFromToday(a.lote?.data_validade);
    if (!atual) grupos.set(chave, { ...a, registros: 1, dias });
    else {
      const maisNovo = new Date(a.data_hora).getTime() > new Date(atual.data_hora).getTime();
      grupos.set(chave, maisNovo ? { ...a, registros: atual.registros + 1, dias } : { ...atual, registros: atual.registros + 1 });
    }
  }
  const gravidade = (d: number | null) => (d === null ? 3 : d < 0 ? 0 : d === 0 ? 1 : 2);
  return [...grupos.values()].sort(
    (a, b) => gravidade(a.dias) - gravidade(b.dias) || new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime(),
  );
}

function titulo(a: Agrupado): string {
  if (!alertaDeValidade(a.tipo_alerta) || a.dias === null) return formatarTipoAlerta(a.tipo_alerta);
  if (a.dias < 0) return 'Validade vencida';
  if (a.dias === 0) return 'Vencimento hoje';
  return 'Vencimento próximo';
}

function mensagem(a: Agrupado): string {
  if (!alertaDeValidade(a.tipo_alerta)) return a.mensagem || formatarTipoAlerta(a.tipo_alerta);
  const partes = [a.lote?.produto?.nome, a.lote?.codigo_lote ? `lote ${a.lote.codigo_lote}` : null];
  return partes.filter(Boolean).join(' · ') || a.mensagem;
}

export function RecentAlerts({ alertas, limite = 5 }: { alertas: ApiAlerta[]; limite?: number }) {
  const t = useTheme();
  const lista = agruparAlertas(alertas).slice(0, limite);

  if (lista.length === 0) {
    return (
      <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>
        Nenhum alerta recente. Quando houver novos alertas, eles aparecerão aqui.
      </Text>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {lista.map((a) => {
        const cor =
          a.dias !== null && a.dias < 0
            ? t.colors.danger
            : a.dias === 0
              ? '#F97316'
              : a.dias !== null && a.dias <= 7
                ? t.colors.warning
                : t.colors.textMuted;
        return (
          <View
            key={a.id_alerta}
            style={{ flexDirection: 'row', gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: t.colors.border }}
            accessible
            accessibilityLabel={`${titulo(a)}. ${mensagem(a)}. ${a.dias !== null ? validityLabel(a.dias) : ''}`}
          >
            <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: cor }} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14, flex: 1 }}>{titulo(a)}</Text>
                <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>{formatDateTime(a.data_hora)}</Text>
              </View>
              <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>{mensagem(a)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {alertaDeValidade(a.tipo_alerta) && a.lote?.data_validade ? <ValidityBadge daysLeft={a.dias} /> : null}
                {a.registros > 1 ? (
                  <Text style={{ color: t.colors.textMuted, fontSize: 12, alignSelf: 'center' }}>{a.registros} registros</Text>
                ) : null}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

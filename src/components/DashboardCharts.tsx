import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import type { ApiGrupoValidade, ApiMovimentacaoSemana } from '../types/api';
import { formatNumber } from '../utils/format';

const BAR_H = 128;
/** Mesma cor do site para a barra "Vencidos no mês" (hsl(0, 72%, 58%)). */
const COR_VENCIDOS_MES = '#E14747';

type MovementProps = {
  weeks: ApiMovimentacaoSemana[];
  /** Há filtros aplicados (muda o texto quando não há movimentação). */
  filtrado?: boolean;
};

/**
 * Movimentação do mês, como no site: o servidor manda o mês dividido em semanas
 * e aqui somamos tudo para mostrar o total de entradas e saídas em barras horizontais.
 */
export function MovementChart({ weeks, filtrado = false }: MovementProps) {
  const t = useTheme();
  const totais = [
    { nome: 'Entradas', cor: t.colors.chartBar1, total: weeks.reduce((s, w) => s + (w.entradas ?? 0), 0) },
    { nome: 'Saídas', cor: t.colors.chartBar2, total: weeks.reduce((s, w) => s + (w.saidas ?? 0), 0) },
  ];
  const saldo = totais[0].total - totais[1].total;
  const max = Math.max(1, ...totais.map((x) => x.total));

  if (totais.every((x) => x.total === 0)) {
    return (
      <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 16 }}>
        {filtrado ? 'Nenhuma entrada ou saída no mês para esta seleção.' : 'Nenhuma entrada ou saída registrada neste mês.'}
      </Text>
    );
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        {totais.map((x) => (
          <Legenda key={x.nome} cor={x.cor} texto={x.nome} valor={x.total} />
        ))}
        <Text
          style={{
            marginLeft: 'auto',
            fontSize: 13,
            fontWeight: '700',
            color: saldo > 0 ? t.colors.success : saldo < 0 ? t.colors.chartBar2 : t.colors.textMuted,
          }}
        >
          Saldo {saldo >= 0 ? '+' : ''}
          {formatNumber(saldo)}
        </Text>
      </View>
      <View style={{ gap: 14 }}>
        {totais.map((x) => (
          <Pressable
            key={x.nome}
            accessibilityRole="button"
            accessibilityLabel={`${x.nome}: ${formatNumber(x.total)} registros no mês`}
            onPress={() => Alert.alert(x.nome, `${formatNumber(x.total)} registro(s) no mês`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <Text style={{ width: 64, fontSize: 12, color: t.colors.textMuted }}>{x.nome}</Text>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View
                style={{
                  height: 28,
                  width: `${Math.max(x.total > 0 ? 2 : 0, (85 * x.total) / max)}%`,
                  backgroundColor: x.cor,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                }}
              />
              <Text style={{ fontSize: 12, fontWeight: '700', color: t.colors.text }}>{formatNumber(x.total)}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Legenda({ cor, texto, valor }: { cor: string; texto: string; valor: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: cor }} />
      <Text style={{ fontSize: 13, color: t.colors.textMuted }}>
        {texto} <Text style={{ fontWeight: '700', color: t.colors.text }}>{formatNumber(valor)}</Text>
      </Text>
    </View>
  );
}

/** Faixas de validade em barras verticais, como no site. */
function Faixas({ grupos, vazio }: { grupos: ApiGrupoValidade[]; vazio: string }) {
  const t = useTheme();
  if (grupos.every((g) => g.quantidade === 0)) {
    return <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>{vazio}</Text>;
  }
  const maior = Math.max(1, ...grupos.map((g) => g.quantidade));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: BAR_H + 20 }}>
        {grupos.map((g) => (
          <View
            key={g.nome}
            accessible
            accessibilityLabel={`${g.nome}: ${formatNumber(g.quantidade)} pacotes`}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: BAR_H + 20 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: t.colors.text, marginBottom: 3 }}>
              {formatNumber(g.quantidade)}
            </Text>
            <View
              style={{
                width: '100%',
                maxWidth: 56,
                height: Math.max(g.quantidade > 0 ? 4 : 0, (g.quantidade / maior) * BAR_H),
                backgroundColor: g.cor,
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
              }}
            />
          </View>
        ))}
      </View>
      <View style={{ height: 1, backgroundColor: t.colors.border }} />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
        {grupos.map((g) => (
          <Text key={g.nome} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: t.colors.textMuted }}>
            {g.nome}
          </Text>
        ))}
      </View>
    </View>
  );
}

type ValidityProps = {
  expiring: number;
  expired: number;
  expiringGroups: ApiGrupoValidade[];
  expiredGroups: ApiGrupoValidade[];
  /** Quarta barra da aba "A vencer". Só aparece se o servidor já envia o campo. */
  expiredThisMonth?: number;
};

/** Abas "A vencer" (até 7 dias + vencidos no mês) e "Vencidos" (por dias de atraso), como no site. */
export function ValidityTabs({ expiring, expired, expiringGroups, expiredGroups, expiredThisMonth }: ValidityProps) {
  const t = useTheme();
  const [aba, setAba] = useState<'proximos' | 'vencidos'>('proximos');
  const gruposProximos =
    expiredThisMonth === undefined
      ? expiringGroups
      : [...expiringGroups, { nome: 'Vencidos no mês', quantidade: expiredThisMonth, cor: COR_VENCIDOS_MES }];

  const Aba = ({ id, rotulo, total }: { id: typeof aba; rotulo: string; total: number }) => {
    const ativa = aba === id;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: ativa }}
        onPress={() => setAba(id)}
        style={{
          flex: 1,
          paddingVertical: 8,
          borderRadius: 8,
          alignItems: 'center',
          backgroundColor: ativa ? t.colors.surface : 'transparent',
          borderWidth: ativa ? 1 : 0,
          borderColor: t.colors.border,
        }}
      >
        <Text style={{ color: ativa ? t.colors.text : t.colors.textMuted, fontWeight: '700', fontSize: 13 }}>
          {rotulo} <Text style={{ color: t.colors.textMuted }}>{total}</Text>
        </Text>
      </Pressable>
    );
  };

  return (
    <View>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 10, backgroundColor: t.colors.background, marginBottom: 16 }}
      >
        <Aba id="proximos" rotulo="A vencer" total={expiring} />
        <Aba id="vencidos" rotulo="Vencidos" total={expired} />
      </View>
      {aba === 'proximos' ? (
        <Faixas grupos={gruposProximos} vazio="Nenhum pacote vence nos próximos 7 dias nesta seleção." />
      ) : (
        <Faixas grupos={expiredGroups} vazio="Nenhum pacote vencido nesta seleção." />
      )}
    </View>
  );
}

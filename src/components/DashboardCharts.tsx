import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import type { ApiGrupoValidade, ApiMovimentacaoSemana } from '../types/api';

const BAR_H = 128;

/** "1–7 dez" → "1–7" no eixo (o mês aparece no subtítulo). */
const rotuloCurto = (nome: string) => nome.split(' ')[0];

export function MovementChart({ weeks }: { weeks: ApiMovimentacaoSemana[] }) {
  const t = useTheme();
  const entradas = weeks.reduce((s, w) => s + (w.entradas ?? 0), 0);
  const saidas = weeks.reduce((s, w) => s + (w.saidas ?? 0), 0);
  const saldo = entradas - saidas;
  const max = Math.max(1, ...weeks.flatMap((w) => [w.entradas, w.saidas]));

  if (entradas === 0 && saidas === 0) {
    return (
      <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 16 }}>
        Nenhuma entrada ou saída registrada neste mês.
      </Text>
    );
  }

  const barra = (valor: number, cor: string, rotulo: string, semana: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${semana}: ${valor} ${rotulo.toLowerCase()}`}
      onPress={() => Alert.alert(rotulo, `${semana}: ${valor} registro(s)`)}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
    >
      <Text style={{ fontSize: 10, fontWeight: '700', color: t.colors.text, marginBottom: 3 }}>{valor}</Text>
      <View
        style={{
          width: '100%',
          height: Math.max(valor > 0 ? 4 : 0, (valor / max) * BAR_H),
          backgroundColor: cor,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
        }}
      />
    </Pressable>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 12 }}>
        <Legenda cor={t.colors.chartBar1} texto={`Entradas ${entradas}`} />
        <Legenda cor={t.colors.chartBar2} texto={`Saídas ${saidas}`} />
        <Text
          style={{
            marginLeft: 'auto',
            fontSize: 13,
            fontWeight: '700',
            color: saldo > 0 ? t.colors.success : saldo < 0 ? t.colors.chartBar2 : t.colors.textMuted,
          }}
        >
          Saldo {saldo >= 0 ? '+' : ''}
          {saldo}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: BAR_H + 22 }}>
        {weeks.map((w) => (
          <View key={w.nome} style={{ flex: 1, flexDirection: 'row', gap: 3, height: BAR_H + 22 }}>
            {barra(w.entradas, t.colors.chartBar1, 'Entradas', w.nome)}
            {barra(w.saidas, t.colors.chartBar2, 'Saídas', w.nome)}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        {weeks.map((w) => (
          <Text key={w.nome} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: t.colors.textMuted }}>
            {rotuloCurto(w.nome)}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: cor }} />
      <Text style={{ fontSize: 13, color: t.colors.textMuted }}>{texto}</Text>
    </View>
  );
}

function Faixas({ grupos, vazio }: { grupos: ApiGrupoValidade[]; vazio: string }) {
  const t = useTheme();
  if (grupos.every((g) => g.quantidade === 0)) {
    return <Text style={{ color: t.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>{vazio}</Text>;
  }
  const maior = Math.max(1, ...grupos.map((g) => g.quantidade));
  return (
    <View style={{ gap: 16 }}>
      {grupos.map((g) => (
        <View key={g.nome}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={{ color: t.colors.text, fontSize: 13 }}>{g.nome}</Text>
            <Text style={{ color: t.colors.text, fontSize: 13, fontWeight: '700' }}>{g.quantidade}</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: t.colors.border }}>
            <View
              style={{
                height: 8,
                borderRadius: 4,
                width: `${(100 * g.quantidade) / maior}%`,
                backgroundColor: g.cor,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

type ValidityProps = {
  expiring: number;
  expired: number;
  expiringGroups: ApiGrupoValidade[];
  expiredGroups: ApiGrupoValidade[];
};

/** Abas "A vencer" (até 7 dias) e "Vencidos" (por dias de atraso), como no site. */
export function ValidityTabs({ expiring, expired, expiringGroups, expiredGroups }: ValidityProps) {
  const t = useTheme();
  const [aba, setAba] = useState<'proximos' | 'vencidos'>('proximos');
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
        <Faixas grupos={expiringGroups} vazio="Nenhum pacote vence nos próximos 7 dias nesta seleção." />
      ) : (
        <Faixas grupos={expiredGroups} vazio="Nenhum pacote vencido nesta seleção." />
      )}
    </View>
  );
}

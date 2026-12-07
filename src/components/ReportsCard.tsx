import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import { fetchRelatorioPreview, relatorioParams, type FiltrosRelatorio } from '../services/api';
import { downloadAndShare, MIME_PDF, MIME_XLSX } from '../services/download';
import { errorMessage } from '../services/http';
import type { ApiRelatorioPreview, TipoRelatorio } from '../types/api';
import { firstDayOfMonthBrasilia, formatDateTime, todayBrasilia } from '../utils/date';
import { formatNumber, formatQuantity } from '../utils/format';
import { Button } from './Button';
import { Card } from './Card';
import { DateField } from './DateField';
import { SectionTitle } from './SectionTitle';
import { SelectField } from './SelectField';

const TIPOS: { valor: TipoRelatorio; rotulo: string }[] = [
  { valor: 'TODOS', rotulo: 'Todos os tipos' },
  { valor: 'Entrada', rotulo: 'Entradas' },
  { valor: 'Saída', rotulo: 'Saídas' },
  { valor: 'Transferência', rotulo: 'Transferências' },
  { valor: 'Perda', rotulo: 'Perdas' },
];
const ROTULO_RESUMO: Record<string, string> = {
  Entrada: 'Entradas',
  Saída: 'Saídas',
  Transferência: 'Transferências',
  Perda: 'Perdas',
};

type Formato = 'PDF' | 'EXCEL';

export function ReportsCard({ style }: { style?: object }) {
  const t = useTheme();
  const [tipo, setTipo] = useState<TipoRelatorio>('TODOS');
  const [tipoOpen, setTipoOpen] = useState(false);
  const [dataInicio, setDataInicio] = useState(firstDayOfMonthBrasilia);
  const [dataFim, setDataFim] = useState(todayBrasilia);
  const [preview, setPreview] = useState<ApiRelatorioPreview | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [exportando, setExportando] = useState<Formato | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const limpar = () => {
    setPreview(null);
    setErro(null);
  };

  const filtros = (): FiltrosRelatorio | null => {
    if (!dataInicio || !dataFim) {
      setErro('Informe as datas de início e fim.');
      return null;
    }
    if (dataFim < dataInicio) {
      setErro('A data final deve ser igual ou posterior à data inicial.');
      return null;
    }
    return { tipo, dataInicio, dataFim };
  };

  const gerarPreview = async () => {
    limpar();
    const f = filtros();
    if (!f) return;
    setCarregando(true);
    try {
      setPreview(await fetchRelatorioPreview(f));
    } catch (e) {
      setErro(errorMessage(e, 'Não foi possível gerar a prévia do relatório.'));
    } finally {
      setCarregando(false);
    }
  };

  const exportar = async (formato: Formato) => {
    if (exportando || carregando) return;
    setErro(null);
    const f = filtros();
    if (!f) return;
    setExportando(formato);
    try {
      const ext = formato === 'PDF' ? 'pdf' : 'xlsx';
      await downloadAndShare(
        '/api/export/inventario',
        { ...relatorioParams(f), formato },
        `relatorio_movimentacao_${f.dataInicio}_${f.dataFim}.${ext}`,
        formato === 'PDF' ? MIME_PDF : MIME_XLSX,
      );
    } catch (e) {
      setErro(errorMessage(e, 'Não foi possível baixar o relatório.'));
    } finally {
      setExportando(null);
    }
  };

  const rotuloTipo = TIPOS.find((x) => x.valor === tipo)?.rotulo ?? 'Todos os tipos';

  return (
    <Card style={style}>
      <SectionTitle title="Relatórios personalizados" subtitle="Escolha o tipo e o período para visualizar ou baixar." />
      <SelectField
        label="Tipo de movimentação"
        value={rotuloTipo}
        options={TIPOS.map((x) => x.rotulo)}
        onChange={(v) => {
          setTipo(TIPOS.find((x) => x.rotulo === v)?.valor ?? 'TODOS');
          limpar();
        }}
        open={tipoOpen}
        onOpenChange={setTipoOpen}
      />
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <DateField label="Data inicial" value={dataInicio} onChange={(v) => { setDataInicio(v); limpar(); }} />
        </View>
        <View style={{ flex: 1 }}>
          <DateField label="Data final" value={dataFim} onChange={(v) => { setDataFim(v); limpar(); }} />
        </View>
      </View>

      {erro ? (
        <Text accessibilityRole="alert" style={{ color: t.colors.danger, fontSize: 13, marginTop: 12 }}>
          {erro}
        </Text>
      ) : null}

      {carregando ? (
        <ActivityIndicator style={{ marginTop: 16 }} color={t.colors.primary} />
      ) : preview ? (
        <View style={{ marginTop: 16, gap: 8 }}>
          <Text style={{ color: t.colors.text, fontWeight: '700' }}>
            {formatNumber(preview.total)} {preview.total === 1 ? 'registro' : 'registros'} no período
            {preview.totalUnidades != null && preview.total > 0 ? (
              <Text style={{ color: t.colors.textMuted, fontWeight: '400' }}>
                {' '}· {formatNumber(preview.totalUnidades)} unidades
              </Text>
            ) : null}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Object.entries(preview.resumo)
              .filter(([, n]) => n > 0)
              .map(([k, n]) => (
                <Text
                  key={k}
                  style={{
                    color: t.colors.textMuted,
                    fontSize: 12,
                    borderWidth: 1,
                    borderColor: t.colors.border,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  {ROTULO_RESUMO[k] ?? k}: {n}
                </Text>
              ))}
          </View>
          {preview.movimentacoes.slice(0, 10).map((m) => (
            <View
              key={String(m.id_movimentacao)}
              style={{ borderTopWidth: 1, borderTopColor: t.colors.border, paddingTop: 8 }}
            >
              <Text style={{ color: t.colors.text, fontSize: 13, fontWeight: '700' }}>
                {m.tipo_movimentacao} · {m.pacote?.lote?.produto?.nome ?? 'Produto não informado'}
              </Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                Lote {m.pacote?.lote?.codigo_lote ?? '—'} · Qtd. {formatQuantity(m.pacote?.quantidade)} ·{' '}
                {formatDateTime(m.data_hora)}
              </Text>
            </View>
          ))}
          {preview.total > Math.min(10, preview.movimentacoes.length) ? (
            <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
              Prévia parcial. Baixe o arquivo para ver todos os registros.
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 10, marginTop: 16 }}>
        <Button title="Pré-visualizar" variant="secondary" onPress={gerarPreview} disabled={carregando || !!exportando} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Button
              title="Baixar PDF"
              variant="ghost"
              loading={exportando === 'PDF'}
              disabled={carregando || !!exportando}
              onPress={() => exportar('PDF')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Baixar Excel"
              variant="ghost"
              loading={exportando === 'EXCEL'}
              disabled={carregando || !!exportando}
              onPress={() => exportar('EXCEL')}
            />
          </View>
        </View>
      </View>
    </Card>
  );
}

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import styled, { useTheme } from 'styled-components/native';
import type { InventoryFilters } from '../types/inventory';
import { useProdutos } from '../hooks/useDashboard';
import { AppTextInput } from './AppTextInput';
import { Button } from './Button';
import { Card } from './Card';
import { DateField } from './DateField';
import { SectionTitle } from './SectionTitle';
import { SelectField } from './SelectField';

const TODOS = 'Todos os produtos';

const Grid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing(3)}px;
`;

const Half = styled.View`
  flex-basis: 46%;
  flex-grow: 1;
`;

const Row = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing(2)}px;
  margin-top: ${({ theme }) => theme.spacing(3)}px;
`;

const Legend = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 13px;
  font-weight: 700;
  margin-top: ${({ theme }) => theme.spacing(3)}px;
  margin-bottom: ${({ theme }) => theme.spacing(2)}px;
`;

type Slice = {
  draft: InventoryFilters;
  setDraftField: <K extends keyof InventoryFilters>(key: K, val: InventoryFilters[K]) => void;
  applyDraft: () => string | null;
  reset: () => void;
  activeCount: number;
};

type Props = {
  title: string;
  filters: Slice;
  /** O Operador consulta pacotes sem data de fabricação: o filtro não se aplica. */
  showManufacture?: boolean;
  style?: object;
};

export function FiltersCard({ title, filters, showManufacture = true, style }: Props) {
  const theme = useTheme();
  const { draft, setDraftField, applyDraft, reset, activeCount } = filters;
  const produtos = useProdutos();
  const [open, setOpen] = useState(false);
  const [produtoOpen, setProdutoOpen] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const opcoes = useMemo(
    () => [TODOS, ...(produtos.data ?? []).map((p) => p.nome)],
    [produtos.data],
  );

  const editar = <K extends keyof InventoryFilters>(k: K, v: InventoryFilters[K]) => {
    setErro(null);
    setDraftField(k, v);
  };

  const aplicar = () => {
    const e = applyDraft();
    setErro(e);
    if (!e) setOpen(false);
  };

  const subtitulo =
    activeCount > 0
      ? `${activeCount} ${activeCount === 1 ? 'filtro aplicado' : 'filtros aplicados'}`
      : 'Toque para filtrar por produto, lote, etiqueta ou datas.';

  return (
    <Card style={style}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? 'Recolher filtros' : 'Expandir filtros'}
      >
        <SectionTitle
          title={title}
          subtitle={subtitulo}
          right={
            <Ionicons
              name={open ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={theme.colors.textMuted}
            />
          }
        />
      </Pressable>

      {open ? (
        <>
          <SelectField
            label="Produto"
            value={draft.categoria || TODOS}
            options={opcoes}
            onChange={(v) => editar('categoria', v === TODOS ? undefined : v)}
            open={produtoOpen}
            onOpenChange={setProdutoOpen}
          />
          {produtos.isError ? (
            <Pressable onPress={() => produtos.refetch()} style={{ marginTop: 6 }}>
              <Text style={{ color: theme.colors.primary, fontSize: 13 }}>
                Não foi possível carregar os produtos. Tocar para tentar de novo.
              </Text>
            </Pressable>
          ) : null}
          <View style={{ height: 12 }} />
          <Grid>
            <Half>
              <AppTextInput
                label="Lote"
                placeholder="Código do lote"
                value={draft.lote ?? ''}
                maxLength={150}
                onChangeText={(t) => editar('lote', t)}
              />
            </Half>
            <Half>
              <AppTextInput
                label="Etiqueta RFID"
                placeholder="Código da etiqueta"
                value={draft.tagRfid ?? ''}
                maxLength={64}
                autoCapitalize="characters"
                autoCorrect={false}
                onChangeText={(t) => editar('tagRfid', t)}
              />
            </Half>
          </Grid>

          {showManufacture ? (
            <>
              <Legend>Fabricação</Legend>
              <Grid>
                <Half>
                  <DateField
                    label="De"
                    value={draft.dataFabricacaoInicio}
                    onChange={(v) => editar('dataFabricacaoInicio', v)}
                  />
                </Half>
                <Half>
                  <DateField
                    label="Até"
                    value={draft.dataFabricacaoFim}
                    onChange={(v) => editar('dataFabricacaoFim', v)}
                  />
                </Half>
              </Grid>
            </>
          ) : null}

          <Legend>Validade</Legend>
          <Grid>
            <Half>
              <DateField
                label="De"
                value={draft.dataValidadeInicio}
                onChange={(v) => editar('dataValidadeInicio', v)}
              />
            </Half>
            <Half>
              <DateField
                label="Até"
                value={draft.dataValidadeFim}
                onChange={(v) => editar('dataValidadeFim', v)}
              />
            </Half>
          </Grid>

          {erro ? (
            <Text
              accessibilityRole="alert"
              style={{ color: theme.colors.danger, fontSize: 13, marginTop: 10 }}
            >
              {erro}
            </Text>
          ) : null}

          <Row>
            <View style={{ flex: 1 }}>
              <Button title="Aplicar filtros" onPress={aplicar} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Limpar"
                variant="secondary"
                onPress={() => {
                  setErro(null);
                  reset();
                }}
              />
            </View>
          </Row>
        </>
      ) : null}
    </Card>
  );
}

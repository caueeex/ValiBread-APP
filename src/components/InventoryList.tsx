import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import styled from 'styled-components/native';
import type { InventoryItem } from '../types/inventory';
import { brDateSortKey } from '../utils/date';
import { formatQuantity } from '../utils/format';
import { Button } from './Button';
import { SelectField } from './SelectField';
import { ValidityBadge } from './ValidityBadge';

export const SORT_OPTIONS = [
  'Validade mais próxima',
  'Validade mais distante',
  'Fabricação mais antiga',
  'Fabricação mais recente',
  'Produto de A a Z',
  'Produto de Z a A',
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

/** Mesma ordenação do site; itens sem data ficam por último. */
export function sortInventory(items: InventoryItem[], ordem: SortOption): InventoryItem[] {
  const porNome = ordem === 'Produto de A a Z' || ordem === 'Produto de Z a A';
  const crescente =
    ordem === 'Validade mais próxima' || ordem === 'Fabricação mais antiga' || ordem === 'Produto de A a Z';
  const valor = (it: InventoryItem) =>
    ordem.startsWith('Validade') ? it.daysLeft : brDateSortKey(it.manufactureDate);

  return [...items].sort((a, b) => {
    if (porNome) {
      const c = a.productName.localeCompare(b.productName, 'pt-BR');
      return crescente ? c : -c;
    }
    const x = valor(a);
    const y = valor(b);
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return crescente ? x - y : y - x;
  });
}

const Item = styled.View`
  padding: ${({ theme }) => theme.spacing(3)}px;
  border-radius: ${({ theme }) => theme.radii.md}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
  margin-top: ${({ theme }) => theme.spacing(3)}px;
  gap: 6px;
`;

const Top = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
`;

const Name = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 15px;
  font-weight: 800;
  flex: 1;
`;

const Meta = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 12px;
`;

const Mono = styled(Meta)`
  font-family: monospace;
`;

const PageMeta = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 12px;
  text-align: center;
  margin-top: ${({ theme }) => theme.spacing(3)}px;
`;

const Row = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing(2)}px;
  margin-top: ${({ theme }) => theme.spacing(2)}px;
`;

export function InventoryRow({ item }: { item: InventoryItem }) {
  return (
    <Item>
      <Top>
        <Name numberOfLines={2}>{item.productName}</Name>
        <ValidityBadge daysLeft={item.daysLeft} />
      </Top>
      <Meta>
        Lote {item.lot || '—'} · Quantidade {formatQuantity(item.quantity)}
      </Meta>
      <Mono selectable>RFID {item.rfid || '—'}</Mono>
      <Meta>
        Fabricação {item.manufactureDate || '—'} · Validade {item.expiryDate || '—'}
      </Meta>
    </Item>
  );
}

type Props = {
  items: InventoryItem[];
  pageSize?: number;
};

/** Inventário com ordenação e paginação (padrão FEFO: validade mais próxima). */
export function InventoryList({ items, pageSize = 10 }: Props) {
  const [ordem, setOrdem] = useState<SortOption>('Validade mais próxima');
  const [ordemOpen, setOrdemOpen] = useState(false);
  const [pagina, setPagina] = useState(0);

  const ordenados = useMemo(() => sortInventory(items, ordem), [items, ordem]);
  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / pageSize));
  const atual = Math.min(pagina, totalPaginas - 1);
  const inicio = atual * pageSize;

  useEffect(() => setPagina(0), [items, ordem]);

  if (items.length === 0) return null;

  return (
    <View>
      <SelectField
        label="Ordenar por"
        value={ordem}
        options={[...SORT_OPTIONS]}
        onChange={(v) => setOrdem(v as SortOption)}
        open={ordemOpen}
        onOpenChange={setOrdemOpen}
      />
      {ordenados.slice(inicio, inicio + pageSize).map((it) => (
        <InventoryRow key={it.id} item={it} />
      ))}
      <PageMeta>
        {inicio + 1}–{Math.min(inicio + pageSize, ordenados.length)} de {ordenados.length} pacotes
      </PageMeta>
      {totalPaginas > 1 ? (
        <Row>
          <View style={{ flex: 1 }}>
            <Button
              title="Anterior"
              variant="secondary"
              disabled={atual === 0}
              onPress={() => setPagina(atual - 1)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Próxima"
              variant="secondary"
              disabled={atual >= totalPaginas - 1}
              onPress={() => setPagina(atual + 1)}
            />
          </View>
        </Row>
      ) : null}
    </View>
  );
}

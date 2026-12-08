import { Ionicons } from '@expo/vector-icons';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import styled, { useTheme } from 'styled-components/native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CHAT_FAB_SCROLL_PADDING, ChatFab } from '../components/ChatFab';
import { EmptyState } from '../components/EmptyState';
import { alertaDeValidade, NotificationList } from '../components/NotificationList';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { useNotificacoes } from '../hooks/useNotificacoes';
import { useNotificacoesLidas } from '../hooks/useNotificacoesLidas';
import { errorMessage } from '../services/http';
import type { ApiNotificacao } from '../types/api';
import { formatNumber, plural } from '../utils/format';

const Page = styled.View`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Content = styled(ScrollView)`
  flex: 1;
  padding-horizontal: ${({ theme }) => theme.spacing(4)}px;
`;

type Filtro = 'todos' | 'vencido' | 'vencendo' | 'outros';
const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'vencido', rotulo: 'Vencidos' },
  { valor: 'vencendo', rotulo: 'A vencer' },
  { valor: 'outros', rotulo: 'Leitores, estoque e cadastros' },
];

const passaNoFiltro = (item: ApiNotificacao, filtro: Filtro) =>
  filtro === 'todos' || (filtro === 'outros' ? !alertaDeValidade(item) : item.tipo === filtro);

type IconName = ComponentProps<typeof Ionicons>['name'];

function CardResumo({ titulo, valor, detalhe, icone, cor }: { titulo: string; valor: number; detalhe: string; icone: IconName; cor: string }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${titulo}: ${valor}. ${detalhe}`}
      style={{
        flexDirection: 'row',
        gap: 12,
        padding: 14,
        borderRadius: t.radii.md,
        borderWidth: 1,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceElevated,
      }}
    >
      <View style={{ padding: 8, borderRadius: 10, backgroundColor: `${cor}22`, alignSelf: 'flex-start' }}>
        <Ionicons name={icone} size={20} color={cor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>{titulo}</Text>
        <Text style={{ color: t.colors.text, fontSize: 24, fontWeight: '800' }}>{formatNumber(valor)}</Text>
        <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{detalhe}</Text>
      </View>
    </View>
  );
}

/**
 * Alertas (Administrador e Gerente), como a página do site: situação atual do
 * estoque, dos leitores e dos cadastros, calculada na hora pelo servidor.
 */
export function AlertsScreen() {
  const t = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const query = useNotificacoes(true);
  const { lidos, marcarLidos } = useNotificacoesLidas();

  const itens = query.data?.notificacoes ?? [];
  const resumo = query.data?.resumo;
  const outros = itens.filter((item) => passaNoFiltro(item, 'outros')).length;
  const visiveis = itens.filter((item) => passaNoFiltro(item, filtro));
  const idsAtuais = itens.map((item) => item.id);
  const naoLidas = itens.filter((item) => !lidos.has(item.id)).length;

  return (
    <Page>
      <Content
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBarHeight + 24 + CHAT_FAB_SCROLL_PADDING }}
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching && !!query.data}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={t.colors.primary}
            colors={[t.colors.primary]}
          />
        }
      >
        <ScreenHeader />

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={{ color: t.colors.text, fontSize: 22, fontWeight: '800' }}>
              Alertas
            </Text>
            <Text style={{ color: t.colors.textMuted, fontSize: 13, marginTop: 4 }}>
              Situação atual do estoque, dos leitores e dos cadastros. Some sozinho quando o problema é resolvido.
            </Text>
          </View>
          <Pressable
            onPress={() => query.refetch()}
            disabled={query.isFetching}
            accessibilityRole="button"
            accessibilityLabel="Atualizar alertas"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, opacity: query.isFetching ? 0.5 : 1 }}
          >
            <Ionicons name="refresh" size={16} color={t.colors.primary} />
            <Text style={{ color: t.colors.primary, fontWeight: '700', fontSize: 13 }}>Atualizar</Text>
          </Pressable>
        </View>

        <View style={{ gap: 10, marginTop: 16 }}>
          <CardResumo
            titulo="Vencidos"
            valor={resumo?.pacotes_vencidos ?? 0}
            detalhe={`pacotes ainda no estoque · ${plural(resumo?.lotes_vencidos ?? 0, 'lote', 'lotes')}`}
            icone="warning-outline"
            cor={t.colors.danger}
          />
          <CardResumo
            titulo="A vencer"
            valor={resumo?.pacotes_a_vencer ?? 0}
            detalhe={`pacotes que vencem hoje ou em até 7 dias · ${plural(resumo?.lotes_a_vencer ?? 0, 'lote', 'lotes')}`}
            icone="calendar-outline"
            cor={t.colors.warning}
          />
          <CardResumo
            titulo="Outros alertas"
            valor={outros}
            detalhe="leitores sem sinal, estoque baixo e cadastros pendentes"
            icone="shield-outline"
            cor="#0EA5E9"
          />
        </View>

        <Card style={{ marginTop: 16 }}>
          <SectionTitle
            title="Lista de alertas"
            subtitle={`Validade agrupada por lote, do mais urgente para o menos urgente · ${plural(itens.length, 'alerta', 'alertas')} · ${naoLidas} não ${naoLidas === 1 ? 'lido' : 'lidos'}`}
          />
          <Pressable
            onPress={() => marcarLidos(idsAtuais, idsAtuais)}
            disabled={!naoLidas}
            accessibilityRole="button"
            accessibilityLabel="Marcar todos os alertas como lidos"
            accessibilityState={{ disabled: !naoLidas }}
            hitSlop={6}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 12, opacity: naoLidas ? 1 : 0.4 }}
          >
            <Ionicons name="checkmark-done" size={16} color={t.colors.primary} />
            <Text style={{ color: t.colors.primary, fontWeight: '700', fontSize: 13 }}>Marcar todos como lidos</Text>
          </Pressable>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {FILTROS.map(({ valor, rotulo }) => {
              const ativo = filtro === valor;
              return (
                <Pressable
                  key={valor}
                  onPress={() => setFiltro(valor)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: ativo }}
                  style={{
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: ativo ? t.colors.primary : t.colors.border,
                    backgroundColor: ativo ? t.colors.primaryMuted : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: ativo ? t.colors.primary : t.colors.textMuted }}>
                    {rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {query.isPending && !query.data ? (
            <ActivityIndicator size="large" color={t.colors.primary} style={{ paddingVertical: 24 }} />
          ) : query.isError && !query.data ? (
            <View>
              <EmptyState
                title="Não foi possível carregar os alertas"
                description={errorMessage(query.error, 'Verifique a conexão com o servidor.')}
                icon="alert-circle-outline"
              />
              <Button title="Tentar novamente" variant="secondary" onPress={() => query.refetch()} />
            </View>
          ) : (
            <NotificationList
              itens={visiveis}
              detalhado
              lidos={lidos}
              onMarcarLida={(id) => marcarLidos([id], idsAtuais)}
              vazio={`Nenhum alerta ${filtro === 'todos' ? 'no momento' : 'neste filtro'}.`}
            />
          )}
        </Card>
      </Content>
      <ChatFab />
    </Page>
  );
}

import { Ionicons } from '@expo/vector-icons';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useEffect, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import styled, { useTheme } from 'styled-components/native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CHAT_FAB_SCROLL_PADDING, ChatFab } from '../components/ChatFab';
import { MovementChart, ValidityTabs } from '../components/DashboardCharts';
import { EmptyState } from '../components/EmptyState';
import { ExpiryPopup } from '../components/ExpiryPopup';
import { FadeInView } from '../components/FadeInView';
import { FiltersCard } from '../components/FiltersCard';
import { InventoryRow } from '../components/InventoryList';
import { NotificationList } from '../components/NotificationList';
import { ReportsCard } from '../components/ReportsCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { useDashboardFilters } from '../context/InventoryFiltersContext';
import { useDashboard } from '../hooks/useDashboard';
import { useExpiryAlerts } from '../hooks/useExpiryAlerts';
import { useNotificacoes } from '../hooks/useNotificacoes';
import { acordarAssistente } from '../services/assistente';
import { errorMessage } from '../services/http';
import { formatDateTime } from '../utils/date';

const Page = styled.View`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Content = styled(ScrollView)`
  flex: 1;
  padding-horizontal: ${({ theme }) => theme.spacing(4)}px;
`;

const Grid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing(3)}px;
  margin-top: ${({ theme }) => theme.spacing(4)}px;
`;

const Metric = styled.View`
  flex-basis: 46%;
  flex-grow: 1;
  background-color: ${({ theme }) => theme.colors.surfaceElevated};
  border-radius: ${({ theme }) => theme.radii.md}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  padding: ${({ theme }) => theme.spacing(3)}px;
  overflow: hidden;
`;

const MetricLabel = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 12px;
  font-weight: 600;
  flex: 1;
`;

const MetricValue = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 26px;
  font-weight: 800;
  margin-top: 8px;
`;

const MetricHint = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 11px;
  margin-top: 2px;
`;

type IconName = ComponentProps<typeof Ionicons>['name'];

function MetricCard({ label, value, hint, icon, color }: { label: string; value: number; hint: string; icon: IconName; color: string }) {
  return (
    <Metric accessible accessibilityLabel={`${label}: ${value}. ${hint}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <MetricLabel>{label}</MetricLabel>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <MetricValue>{value}</MetricValue>
      <MetricHint>{hint}</MetricHint>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: color, opacity: 0.7 }} />
    </Metric>
  );
}

export function DashboardScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const filters = useDashboardFilters();
  const dashboard = useDashboard(filters.applied);
  const expiry = useExpiryAlerts();
  const notificacoes = useNotificacoes();
  const data = dashboard.data;
  const mes = data?.movement[0]?.nome.split(' ')[1];
  const filtrado = filters.activeCount > 0;

  // Começa a acordar o assistente enquanto o painel carrega, para o chat abrir mais rápido.
  useEffect(() => acordarAssistente(), []);

  return (
    <Page>
      <Content
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBarHeight + 24 + CHAT_FAB_SCROLL_PADDING }}
        refreshControl={
          <RefreshControl
            refreshing={dashboard.isFetching && !!data}
            onRefresh={() => {
              void dashboard.refetch();
            }}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        <FadeInView>
          <ScreenHeader />
        </FadeInView>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 12, flex: 1 }}>
            {data ? `Atualizado em ${formatDateTime(data.generatedAt)}` : ' '}
          </Text>
          <Pressable
            onPress={() => dashboard.refetch()}
            disabled={dashboard.isFetching}
            accessibilityRole="button"
            accessibilityLabel="Atualizar indicadores"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, opacity: dashboard.isFetching ? 0.5 : 1 }}
          >
            <Ionicons name="refresh" size={16} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>Atualizar</Text>
          </Pressable>
        </View>

        <FiltersCard title="Filtros do estoque" filters={filters} style={{ marginTop: 8 }} />

        {dashboard.isPending && !data ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : !data ? (
          <View>
            <EmptyState
              title="Não foi possível carregar o dashboard"
              description={errorMessage(dashboard.error, 'Verifique a conexão com o servidor.')}
              icon="alert-circle-outline"
            />
            <Button title="Tentar novamente" variant="secondary" onPress={() => dashboard.refetch()} />
          </View>
        ) : (
          <>
            <Grid>
              <MetricCard label="Pacotes ativos" value={data.totalItems} hint="Em estoque ou separados" icon="cube-outline" color={theme.colors.primary} />
              <MetricCard label="Aguardando expedição" value={data.itemsForDelivery} hint="Pacotes separados" icon="checkmark-done-outline" color="#3B82F6" />
              <MetricCard label="Validade próxima" value={data.expiringItems} hint="Vencem hoje ou em até 7 dias" icon="calendar-outline" color={theme.colors.warning} />
              <MetricCard label="Itens vencidos" value={data.expiredItems} hint="Ainda em estoque" icon="warning-outline" color={theme.colors.danger} />
            </Grid>

            <Card style={{ marginTop: 16 }}>
              <SectionTitle
                title="Alertas recentes"
                subtitle={`Exibindo até 5 de ${notificacoes.data?.total ?? 0} alertas`}
                right={
                  <Pressable accessibilityRole="link" onPress={() => navigation.navigate('Alerts' as never)} hitSlop={8}>
                    <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>Ver todos</Text>
                  </Pressable>
                }
              />
              {notificacoes.isPending && !notificacoes.data ? (
                <ActivityIndicator color={theme.colors.primary} style={{ paddingVertical: 12 }} />
              ) : notificacoes.isError && !notificacoes.data ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>
                  {errorMessage(notificacoes.error, 'Não foi possível carregar os alertas.')}
                </Text>
              ) : (
                <NotificationList itens={notificacoes.data?.notificacoes ?? []} limite={5} />
              )}
            </Card>

            <Card style={{ marginTop: 16 }}>
              <SectionTitle title="Validade do estoque" subtitle="Pacotes por faixa de vencimento" />
              <ValidityTabs
                expiring={data.expiringItems}
                expired={data.expiredItems}
                expiringGroups={data.expiringGroups}
                expiredGroups={data.expiredGroups}
                expiredThisMonth={data.expiredThisMonth}
              />
            </Card>

            <Card style={{ marginTop: 16 }}>
              <SectionTitle
                title="Movimentação do mês"
                subtitle={`${filtrado ? 'Total de registros da seleção' : 'Total de registros de todo o estoque'}${mes ? ` · ${mes}` : ''}`}
              />
              <MovementChart weeks={data.movement} filtrado={filtrado} />
            </Card>

            <Card style={{ marginTop: 16 }}>
              <SectionTitle
                title="Prioridade FEFO"
                subtitle="Pacotes ativos com a validade mais próxima"
                right={
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => navigation.navigate('Inventory' as never)}
                    hitSlop={8}
                  >
                    <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>Ver todos</Text>
                  </Pressable>
                }
              />
              {data.items.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 13, paddingVertical: 12 }}>
                  Nenhum pacote encontrado. Ajuste os filtros para ampliar a busca.
                </Text>
              ) : (
                data.items.slice(0, 5).map((it) => <InventoryRow key={it.id} item={it} />)
              )}
            </Card>

            <ReportsCard style={{ marginTop: 16 }} />
          </>
        )}
      </Content>
      <ChatFab />
      <ExpiryPopup
        visible={expiry.visible}
        alertas={expiry.alertas}
        resumo={expiry.resumo}
        onClose={expiry.close}
        onOpenAlerts={() => navigation.navigate('Alerts' as never)}
      />
    </Page>
  );
}

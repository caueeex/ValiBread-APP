import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import styled, { useTheme } from 'styled-components/native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CHAT_FAB_SCROLL_PADDING, ChatFab } from '../components/ChatFab';
import { EmptyState } from '../components/EmptyState';
import { FiltersCard } from '../components/FiltersCard';
import { InventoryList } from '../components/InventoryList';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { useAuth } from '../context/AuthContext';
import { useInventoryTabFilters } from '../context/InventoryFiltersContext';
import { useInventory } from '../hooks/useDashboard';
import { errorMessage } from '../services/http';

const Page = styled.View`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Content = styled(ScrollView)`
  flex: 1;
  padding-horizontal: ${({ theme }) => theme.spacing(4)}px;
`;

export function InventoryScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { isGestao } = useAuth();
  const filters = useInventoryTabFilters();
  const query = useInventory(filters.applied);
  const items = query.data ?? [];

  return (
    <Page>
      <Content
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: tabBarHeight + 24 + (isGestao ? CHAT_FAB_SCROLL_PADDING : 0),
        }}
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching && !!query.data}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        <ScreenHeader />
        <FiltersCard
          title="Filtros do inventário"
          filters={filters}
          showManufacture={isGestao}
          style={{ marginTop: 8 }}
        />

        <Card style={{ marginTop: 16 }}>
          <SectionTitle
            title={isGestao ? 'Inventário ativo' : 'Consulta de estoque'}
            subtitle="Pacotes em estoque ou separados · validade mais próxima primeiro (FEFO)"
          />
          {query.isPending && !query.data ? (
            <ActivityIndicator size="large" color={theme.colors.primary} style={{ paddingVertical: 24 }} />
          ) : query.isError && !query.data ? (
            <View>
              <EmptyState
                title="Não foi possível carregar"
                description={errorMessage(query.error, 'Verifique a conexão com o servidor.')}
                icon="alert-circle-outline"
              />
              <Button title="Tentar novamente" variant="secondary" onPress={() => query.refetch()} />
            </View>
          ) : items.length === 0 ? (
            <EmptyState
              title="Nenhum pacote encontrado"
              description="Ajuste os filtros ou toque em Limpar para ver todo o estoque."
              icon="cube-outline"
            />
          ) : (
            <InventoryList items={items} />
          )}
        </Card>
      </Content>
      {isGestao ? <ChatFab /> : null}
    </Page>
  );
}

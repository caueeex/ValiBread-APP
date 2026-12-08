import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from 'styled-components/native';
import { useAuth } from '../context/AuthContext';
import { useNotificacoes } from '../hooks/useNotificacoes';
import { useNotificacoesLidas } from '../hooks/useNotificacoesLidas';
import { AlertsScreen } from '../screens/AlertsScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { InventoryScreen } from '../screens/InventoryScreen';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const t = useTheme();
  // Mesma regra do site: o painel de gestão é de Administrador e Gerente;
  // o Operador fica com a consulta de estoque.
  const { isGestao } = useAuth();
  // Contador da aba Alertas: alertas ainda não lidos, como o sino do site.
  const alertas = useNotificacoes().data?.notificacoes ?? [];
  const { lidos } = useNotificacoesLidas();
  const naoLidas = alertas.filter((item) => !lidos.has(item.id)).length;

  return (
    <Tab.Navigator
      key={isGestao ? 'gestao' : 'operador'}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: t.colors.surface,
          borderTopColor: t.colors.border,
        },
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.textMuted,
      }}
    >
      {isGestao ? (
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            title: 'Início',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home-outline" color={color} size={size} />
            ),
          }}
        />
      ) : null}
      {isGestao ? (
        <Tab.Screen
          name="Alerts"
          component={AlertsScreen}
          options={{
            title: 'Alertas',
            tabBarBadge: naoLidas > 0 ? (naoLidas > 9 ? '9+' : naoLidas) : undefined,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="notifications-outline" color={color} size={size} />
            ),
          }}
        />
      ) : null}
      <Tab.Screen
        name="Inventory"
        component={InventoryScreen}
        options={{
          title: isGestao ? 'Inventário' : 'Estoque',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cube-outline" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

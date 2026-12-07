import { Ionicons } from '@expo/vector-icons';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import type { ApiNotificacao, ApiResumoValidade } from '../types/api';
import { plural } from '../utils/format';
import { validityLabel } from '../utils/validity';
import { Button } from './Button';

type Props = {
  visible: boolean;
  /** Alertas de validade ("vencido" e "vencendo"), um por lote. */
  alertas: ApiNotificacao[];
  resumo?: ApiResumoValidade;
  onClose: () => void;
  onOpenAlerts?: () => void;
};

function descricao(alertas: ApiNotificacao[], resumo?: ApiResumoValidade): string {
  if (!resumo) return `${plural(alertas.length, 'lote precisa', 'lotes precisam')} de atenção.`;
  const partes = [
    resumo.pacotes_vencidos ? `${plural(resumo.pacotes_vencidos, 'pacote vencido', 'pacotes vencidos')} ainda no estoque` : null,
    resumo.pacotes_a_vencer ? `${plural(resumo.pacotes_a_vencer, 'pacote vence', 'pacotes vencem')} em até 7 dias` : null,
  ].filter(Boolean);
  return `${partes.join(' e ')}.`;
}

/** Popup de validade dos lotes (mesmo do site): vencidos e a vencer em até 7 dias. */
export function ExpiryPopup({ visible, alertas, resumo, onClose, onOpenAlerts }: Props) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.colors.overlay, justifyContent: 'center', padding: 20 }}>
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: t.colors.surfaceElevated,
            borderRadius: t.radii.lg,
            borderWidth: 1,
            borderColor: t.colors.danger,
            padding: 18,
            maxHeight: '80%',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="warning-outline" size={22} color={t.colors.danger} />
            <Text accessibilityRole="header" style={{ color: t.colors.danger, fontSize: 17, fontWeight: '800' }}>
              Validade dos lotes
            </Text>
          </View>
          <Text style={{ color: t.colors.text, marginTop: 6, marginBottom: 12 }}>{descricao(alertas, resumo)}</Text>
          <ScrollView style={{ flexGrow: 0 }}>
            {alertas.map((a) => {
              const urgente = a.tipo === 'vencido' || (a.dias ?? 99) <= 3;
              return (
                <View
                  key={a.id}
                  style={{
                    flexDirection: 'row',
                    gap: 10,
                    padding: 10,
                    borderRadius: 10,
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: t.colors.border,
                    backgroundColor: urgente ? 'rgba(239,68,68,0.12)' : 'rgba(234,179,8,0.12)',
                  }}
                >
                  <Ionicons
                    name="time-outline"
                    size={18}
                    color={urgente ? t.colors.danger : t.colors.warning}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.colors.text, fontSize: 14 }}>{a.descricao}</Text>
                    {a.dias !== undefined ? (
                      <Text
                        style={{
                          marginTop: 2,
                          fontSize: 12,
                          fontWeight: '700',
                          color: urgente ? t.colors.danger : t.colors.warning,
                        }}
                      >
                        {validityLabel(a.dias)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Button title="Fechar" variant="secondary" onPress={onClose} />
            </View>
            {onOpenAlerts ? (
              <View style={{ flex: 1 }}>
                <Button
                  title="Ver alertas"
                  onPress={() => {
                    onClose();
                    onOpenAlerts();
                  }}
                />
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

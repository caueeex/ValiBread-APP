import { Ionicons } from '@expo/vector-icons';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useTheme } from 'styled-components/native';
import type { ApiAlerta } from '../types/api';
import { daysFromToday } from '../utils/date';
import { validityLabel } from '../utils/validity';
import { Button } from './Button';

type Props = {
  visible: boolean;
  alertas: ApiAlerta[];
  onClose: () => void;
};

/** Aviso diário: lotes que vencem em até 7 dias (mesmo popup do site). */
export function ExpiryPopup({ visible, alertas, onClose }: Props) {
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
              Lotes próximos do vencimento
            </Text>
          </View>
          <Text style={{ color: t.colors.text, marginTop: 6, marginBottom: 12 }}>
            {alertas.length === 1 ? 'Um lote vence em até 7 dias.' : `${alertas.length} lotes vencem em até 7 dias.`}
          </Text>
          <ScrollView style={{ flexGrow: 0 }}>
            {alertas.map((a) => {
              const dias = daysFromToday(a.lote?.data_validade);
              const urgente = dias !== null && dias <= 3;
              return (
                <View
                  key={a.id_alerta}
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
                    <Text style={{ color: t.colors.text, fontSize: 14 }}>{a.mensagem}</Text>
                    {dias !== null ? (
                      <Text
                        style={{
                          marginTop: 2,
                          fontSize: 12,
                          fontWeight: '700',
                          color: urgente ? t.colors.danger : t.colors.warning,
                        }}
                      >
                        {validityLabel(dias)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View style={{ marginTop: 12 }}>
            <Button title="Entendi" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

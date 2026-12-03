import type { ValidityLevel } from '../types/inventory';

/** Mesmas faixas do site: vencido, até 3 dias, até 7 dias. */
export function validityLevel(daysLeft: number | null): ValidityLevel {
  if (daysLeft === null) return 'none';
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 3) return 'critical';
  if (daysLeft <= 7) return 'warning';
  return 'ok';
}

/** Mesmos textos do site. */
export function validityLabel(daysLeft: number | null): string {
  if (daysLeft === null) return 'Sem validade';
  if (daysLeft < 0) {
    const n = Math.abs(daysLeft);
    return `Vencido há ${n} ${n === 1 ? 'dia' : 'dias'}`;
  }
  if (daysLeft === 0) return 'Vence hoje';
  if (daysLeft === 1) return 'Vence amanhã';
  return `Vence em ${daysLeft} dias`;
}

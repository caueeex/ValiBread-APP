import styled, { type DefaultTheme } from 'styled-components/native';
import type { ValidityLevel } from '../types/inventory';
import { validityLabel, validityLevel } from '../utils/validity';

function cor(theme: DefaultTheme, level: ValidityLevel): string {
  switch (level) {
    case 'expired':
    case 'critical':
      return theme.colors.danger;
    case 'warning':
      return theme.colors.warning;
    case 'ok':
      return theme.colors.success;
    default:
      return theme.colors.textMuted;
  }
}

function fundo(level: ValidityLevel): string {
  switch (level) {
    case 'expired':
      return 'rgba(239,68,68,0.28)';
    case 'critical':
      return 'rgba(239,68,68,0.16)';
    case 'warning':
      return 'rgba(234,179,8,0.18)';
    case 'ok':
      return 'rgba(34,197,94,0.16)';
    default:
      return 'rgba(148,163,184,0.16)';
  }
}

const Badge = styled.View<{ $level: ValidityLevel }>`
  padding-vertical: 4px;
  padding-horizontal: 10px;
  border-radius: 999px;
  align-self: flex-start;
  background-color: ${({ $level }) => fundo($level)};
  border-width: 1px;
  border-color: ${({ theme, $level }) => cor(theme, $level)};
`;

const Label = styled.Text<{ $level: ValidityLevel }>`
  color: ${({ theme, $level }) => cor(theme, $level)};
  font-size: 12px;
  font-weight: 700;
`;

export function ValidityBadge({ daysLeft }: { daysLeft: number | null }) {
  const level = validityLevel(daysLeft);
  return (
    <Badge $level={level}>
      <Label $level={level}>{validityLabel(daysLeft)}</Label>
    </Badge>
  );
}

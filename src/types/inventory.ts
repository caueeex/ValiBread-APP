import type { ApiAlerta, ApiGrupoValidade, ApiMovimentacaoSemana } from './api';

export type ValidityLevel = 'ok' | 'warning' | 'critical' | 'expired' | 'none';

export interface InventoryItem {
  id: string;
  productName: string;
  lot: string;
  rfid: string;
  /** DD/MM/AAAA ou vazio */
  manufactureDate: string;
  /** DD/MM/AAAA ou vazio */
  expiryDate: string;
  /** Dias até o vencimento (negativo = vencido, null = sem validade). */
  daysLeft: number | null;
}

/** Filtros iguais aos do site (datas em AAAA-MM-DD). */
export interface InventoryFilters {
  categoria?: string;
  lote?: string;
  tagRfid?: string;
  dataFabricacaoInicio?: string;
  dataFabricacaoFim?: string;
  dataValidadeInicio?: string;
  dataValidadeFim?: string;
}

export interface DashboardPayload {
  items: InventoryItem[];
  totalItems: number;
  itemsForDelivery: number;
  expiringItems: number;
  expiredItems: number;
  expiringGroups: ApiGrupoValidade[];
  expiredGroups: ApiGrupoValidade[];
  movement: ApiMovimentacaoSemana[];
  recentAlerts: ApiAlerta[];
  totalAlerts: number;
  generatedAt: string;
}

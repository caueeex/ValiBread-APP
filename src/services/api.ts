import type {
  ApiAlerta,
  ApiDashboardData,
  ApiPacote,
  ApiProduto,
  ApiRelatorioPreview,
  LoginResponse,
  TipoRelatorio,
} from '../types/api';
import type { DashboardPayload, InventoryFilters, InventoryItem } from '../types/inventory';
import { daysFromToday, formatDisplayDate, isoDateBrasilia, todayBrasilia } from '../utils/date';
import { apiRequest } from './http';

// ── Autenticação ─────────────────────────────────────────────────────────

export function loginRequest(email: string, senha: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: { email: email.trim(), senha },
    publico: true,
  });
}

/** O cadastro público pode estar fechado no servidor (produção). */
export async function fetchCadastroPublico(): Promise<boolean> {
  const { cadastroPublico } = await apiRequest<{ cadastroPublico: boolean }>('/api/auth/config', {
    publico: true,
  });
  return cadastroPublico === true;
}

/** O servidor sempre cria a conta como Operador; o app não escolhe perfil. */
export function registerRequest(nome: string, email: string, senha: string) {
  return apiRequest<{ mensagem: string }>('/api/auth/cadastro', {
    method: 'POST',
    body: { nome: nome.trim(), email: email.trim(), senha },
    publico: true,
  });
}

// ── Dashboard e inventário ────────────────────────────────────────────────

function filtrosParaParams(f: InventoryFilters) {
  return {
    categoria: f.categoria,
    lote: f.lote,
    tagRfid: f.tagRfid,
    dataFabricacaoInicio: f.dataFabricacaoInicio,
    dataFabricacaoFim: f.dataFabricacaoFim,
    dataValidadeInicio: f.dataValidadeInicio,
    dataValidadeFim: f.dataValidadeFim,
  };
}

export function mapDashboard(data: ApiDashboardData): DashboardPayload {
  const items: InventoryItem[] = (data.inventarioAtivoFEFO ?? []).map((row) => ({
    id: String(row.idPacote),
    productName: row.nome,
    lot: row.lote ?? '',
    rfid: row.tagRfid ?? '',
    manufactureDate: row.dataFabricacao ?? '',
    expiryDate: row.dataValidade ?? '',
    daysLeft: row.diasRestantes,
  }));
  return {
    items,
    totalItems: data.visaoGeral?.totalItens ?? 0,
    itemsForDelivery: data.visaoGeral?.marcadosEntrega ?? 0,
    expiringItems: data.alertaValidade?.totalCriticos ?? 0,
    expiredItems: data.itensVencidos?.totalVencidos ?? 0,
    expiringGroups: data.alertaValidade?.grupos ?? [],
    expiredGroups: data.itensVencidos?.grupos ?? [],
    movement: data.movimentacaoMes ?? [],
    recentAlerts: data.alertasRecentes ?? [],
    totalAlerts: data.totalAlertasRegistrados ?? 0,
    generatedAt: data.geradoEm,
  };
}

/** GET /api/dashboard — Administrador e Gerente. */
export async function fetchDashboard(
  filters: InventoryFilters,
  signal?: AbortSignal,
): Promise<DashboardPayload> {
  const data = await apiRequest<ApiDashboardData>('/api/dashboard', {
    params: filtrosParaParams(filters),
    signal,
  });
  return mapDashboard(data);
}

export function fetchProdutos(): Promise<ApiProduto[]> {
  return apiRequest<ApiProduto[]>('/api/produto');
}

function etiquetaAtual(p: ApiPacote): string {
  const lista = Array.isArray(p.rfid_etiqueta) ? p.rfid_etiqueta : p.rfid_etiqueta ? [p.rfid_etiqueta] : [];
  return lista.find((e) => e.status === 'ATIVO')?.epc ?? lista[0]?.epc ?? '';
}

/**
 * Consulta de estoque do Operador (GET /api/pacote), como no site.
 * Só pacotes armazenados (EM_ESTOQUE / SEPARADO); filtros aplicados no app.
 */
export async function fetchEstoqueOperador(
  filters: InventoryFilters,
  signal?: AbortSignal,
): Promise<InventoryItem[]> {
  const pacotes = await apiRequest<ApiPacote[]>('/api/pacote', { signal });
  const contem = (valor: string, termo?: string) =>
    !termo?.trim() || valor.toLowerCase().includes(termo.trim().toLowerCase());

  return pacotes
    .filter((p) => p.status === 'EM_ESTOQUE' || p.status === 'SEPARADO')
    .filter((p) => {
      const validade = p.lote?.data_validade ?? '';
      if (filters.categoria && p.lote?.produto?.nome !== filters.categoria) return false;
      if (!contem(p.lote?.codigo_lote ?? '', filters.lote)) return false;
      if (!contem(etiquetaAtual(p), filters.tagRfid)) return false;
      if (filters.dataValidadeInicio && (!validade || validade < filters.dataValidadeInicio)) return false;
      if (filters.dataValidadeFim && (!validade || validade > filters.dataValidadeFim)) return false;
      return true;
    })
    .map((p) => ({
      id: String(p.id_pacote),
      productName: p.lote?.produto?.nome ?? 'Sem nome',
      lot: p.lote?.codigo_lote ?? '',
      rfid: etiquetaAtual(p),
      manufactureDate: '',
      expiryDate: formatDisplayDate(p.lote?.data_validade),
      daysLeft: daysFromToday(p.lote?.data_validade),
    }))
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity));
}

// ── Alertas ───────────────────────────────────────────────────────────────

/** Gera os alertas de vencimento do dia (o servidor evita duplicar). */
export function checkVencimentosDiario(): Promise<unknown> {
  return apiRequest('/api/alerta/check-diario', { method: 'POST' });
}

/** Alertas de vencimento próximo registrados hoje (Brasília). */
export async function fetchAlertasVencimentoHoje(): Promise<ApiAlerta[]> {
  const alertas = await apiRequest<ApiAlerta[]>('/api/alerta', {
    params: { tipo_alerta: 'VENCIMENTO_PROXIMO' },
  });
  const hoje = todayBrasilia();
  return (alertas ?? []).filter((a) => a.data_hora && isoDateBrasilia(a.data_hora) === hoje);
}

// ── Relatórios ────────────────────────────────────────────────────────────

export type FiltrosRelatorio = { tipo: TipoRelatorio; dataInicio: string; dataFim: string };

export function relatorioParams(f: FiltrosRelatorio) {
  return {
    dataInicio: f.dataInicio,
    dataFim: f.dataFim,
    tipo: f.tipo === 'TODOS' ? undefined : f.tipo,
  };
}

export function fetchRelatorioPreview(f: FiltrosRelatorio): Promise<ApiRelatorioPreview> {
  return apiRequest<ApiRelatorioPreview>('/api/relatorio/preview', { params: relatorioParams(f) });
}

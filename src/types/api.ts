/** Contratos da API do ValiBread (mesmos usados pelo site). */

export type Perfil = 'Administrador' | 'Gerente' | 'Operador' | (string & {});

export type ApiUsuario = {
  id: number;
  id_perfil: number;
  nome: string;
  email: string;
  perfil: Perfil;
};

export type LoginResponse = { token: string; usuario: ApiUsuario };

export type ApiGrupoValidade = { nome: string; quantidade: number; cor: string };

export type ApiMovimentacaoSemana = { nome: string; entradas: number; saidas: number };

export type ApiItemInventario = {
  idPacote: number;
  tagRfid: string;
  nome: string;
  lote: string;
  /** Unidades no pacote. null = não informada (pacotes antigos). */
  quantidade: number | null;
  /** DD/MM/AAAA ou vazio */
  dataFabricacao: string;
  /** DD/MM/AAAA ou vazio */
  dataValidade: string;
  /** Calculado pelo servidor no fuso de Brasília. null = sem validade. */
  diasRestantes: number | null;
  status: string;
  critico: boolean;
  highlight: boolean;
};

export type ApiDashboardData = {
  visaoGeral: { totalItens: number; marcadosEntrega: number };
  /** vencidosMes: pacotes já vencidos com validade dentro do mês atual. */
  alertaValidade: { totalCriticos: number; grupos: ApiGrupoValidade[]; vencidosMes?: number };
  itensVencidos: { totalVencidos: number; grupos: ApiGrupoValidade[] };
  movimentacaoMes: ApiMovimentacaoSemana[];
  inventarioAtivoFEFO: ApiItemInventario[];
  geradoEm: string;
};

export type TipoNotificacao = 'vencido' | 'vencendo' | 'estoque' | 'leitor' | 'cadastro';

/** GET /api/notificacoes: alertas calculados na hora (mesma regra dos cards do dashboard). */
export type ApiNotificacao = {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  /** Instante do acontecimento (ISO) ou null quando não há um momento certo. */
  data: string | null;
  /** Página do site onde o problema é resolvido. */
  link: string;
  /** Só em "vencido" e "vencendo": dias até a validade (negativo = vencido), pacotes do lote e a validade. */
  dias?: number;
  pacotes?: number;
  data_validade?: string;
};

export type ApiResumoValidade = {
  pacotes_vencidos: number;
  pacotes_a_vencer: number;
  lotes_vencidos: number;
  lotes_a_vencer: number;
};

export type ApiNotificacoes = {
  total: number;
  resumo: ApiResumoValidade;
  notificacoes: ApiNotificacao[];
};

export type ApiProduto = {
  id_produto: number;
  nome: string;
  descricao?: string | null;
  estoque_minimo: number;
};

export type PacoteStatus = 'EM_ESTOQUE' | 'SEPARADO' | 'EXPEDIDO' | 'EXCLUIDO';

/** GET /api/pacote (consulta de estoque do Operador). */
export type ApiPacote = {
  id_pacote: number;
  status: PacoteStatus;
  quantidade?: number | null;
  lote?: {
    id_lote: number;
    codigo_lote: string;
    data_validade: string | null;
    status?: string | null;
    produto?: { nome: string } | null;
  } | null;
  rfid_etiqueta?: { epc: string; status: string }[] | { epc: string; status: string } | null;
};

export type TipoRelatorio = 'TODOS' | 'Entrada' | 'Saída' | 'Transferência' | 'Perda';

export type ApiRelatorioPreview = {
  total: number;
  /** Soma das quantidades dos pacotes do período (servidores mais novos). */
  totalUnidades?: number;
  resumo: Record<string, number>;
  movimentacoes: {
    id_movimentacao: number | string;
    tipo_movimentacao: string;
    data_hora: string;
    pacote?: { quantidade?: number | null; lote?: { codigo_lote: string; produto?: { nome: string } | null } | null } | null;
  }[];
};

/** Mensagem do assistente (Socket.IO, evento bot_message). */
export type BotOption = { key: string; label: string };
export type BotDocumento = { id_export: number; nome_arquivo: string };
export type BotResponse = { message: string; options?: BotOption[]; exportacao?: BotDocumento };

import { API_URL, isApiConfigured } from './config';
import { clearAuthSession, getStoredToken } from './authStorage';
import { emitUnauthorized } from './authEvents';

const TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(
    message: string,
    /** 0 = sem resposta do servidor (rede, timeout ou API não configurada). */
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type Params = Record<string, string | number | undefined | null>;

export function buildUrl(path: string, params?: Params): string {
  const query = Object.entries(params ?? {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`)
    .join('&');
  return `${API_URL}${path}${query ? `?${query}` : ''}`;
}

export async function authHeaders(): Promise<Record<string, string>> {
  const token = await getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Sessão expirada ou revogada: limpa e volta ao login. */
export async function handleUnauthorized(): Promise<void> {
  const token = await getStoredToken();
  if (!token) return;
  await clearAuthSession();
  emitUnauthorized();
}

function mensagemPadrao(status: number): string {
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Seu perfil não tem permissão para esta ação.';
  if (status === 429) return 'Muitas tentativas. Aguarde antes de tentar novamente.';
  if (status >= 500) return 'O servidor não conseguiu concluir. Tente novamente.';
  return 'Não foi possível concluir. Tente novamente.';
}

export async function readApiError(response: Response): Promise<ApiError> {
  let mensagem = '';
  try {
    const data = await response.json();
    if (data && typeof data.erro === 'string') mensagem = data.erro;
  } catch {
    /* corpo sem JSON */
  }
  return new ApiError(mensagem || mensagemPadrao(response.status), response.status);
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  params?: Params;
  body?: unknown;
  signal?: AbortSignal;
  /** Login e cadastro: um 401 significa credencial errada, não sessão expirada. */
  publico?: boolean;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError('O endereço da API não está configurado no app.', 0);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  options.signal?.addEventListener('abort', () => controller.abort());

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.params), {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.publico ? {} : await authHeaders()),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique a internet e se a API está no ar.',
      0,
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    if (response.status === 401 && !options.publico) await handleUnauthorized();
    throw await readApiError(response);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(error: unknown, fallback = 'Algo inesperado aconteceu. Tente novamente.'): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const semBarraFinal = (valor: string) => valor.trim().replace(/\/+$/, '');

/** Backend Express do ValiBread (mesma API do site). */
export const API_URL = semBarraFinal(process.env.EXPO_PUBLIC_API_URL ?? '');

/** Servidor Socket.IO do assistente. Sem configuração, usa o host da API na porta 3002. */
export const CHATBOT_URL = (() => {
  const configurada = semBarraFinal(process.env.EXPO_PUBLIC_CHATBOT_URL ?? '');
  if (configurada) return configurada;
  if (!API_URL) return '';
  try {
    const url = new URL(API_URL);
    url.port = '3002';
    return semBarraFinal(url.origin);
  } catch {
    return '';
  }
})();

export function isApiConfigured(): boolean {
  return API_URL.length > 0;
}

if (__DEV__ && !isApiConfigured()) {
  console.warn('[config] Defina EXPO_PUBLIC_API_URL no .env (ex.: http://192.168.0.10:3000).');
}

import { CHATBOT_URL } from './config';

// No plano gratuito do Render, o serviço do assistente dorme sem uso e leva
// de 20 s a 1 min para acordar. Mesmo comportamento do site.
const INTERVALO_ACORDAR_MS = 5 * 60_000;
let ultimoAcordar = 0;

/** Acorda o serviço do assistente antes de o chat abrir. Falhas são ignoradas. */
export function acordarAssistente(): void {
  if (!CHATBOT_URL || Date.now() - ultimoAcordar < INTERVALO_ACORDAR_MS) return;
  ultimoAcordar = Date.now();
  void fetch(`${CHATBOT_URL}/health`, { cache: 'no-store' }).catch(() => undefined);
}

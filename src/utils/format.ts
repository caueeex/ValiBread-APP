/** 1234 → "1.234" (sem depender de Intl no Hermes). */
export function formatNumber(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** "1 pacote" / "3 pacotes". */
export const plural = (n: number, um: string, varios: string) => `${formatNumber(n)} ${n === 1 ? um : varios}`;

/**
 * Quantidade de um pacote, como no site: "12 un." ou "—".
 * Pacotes antigos ficaram com 0 no banco, o que significa "não informada".
 */
export function formatQuantity(quantidade: number | null | undefined): string {
  return quantidade != null && quantidade > 0 ? `${formatNumber(quantidade)} un.` : '—';
}

/** Normaliza a quantidade vinda da API: 0, negativo ou ausente → null. */
export function quantidadeOuNull(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isInteger(valor) && valor > 0 ? valor : null;
}

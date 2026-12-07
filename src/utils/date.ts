const DIA_MS = 86_400_000;

/**
 * "AAAA-MM-DD" como data LOCAL. `new Date('2026-12-05')` seria meia-noite UTC,
 * que no Brasil ainda é o dia anterior — origem do erro de um dia a menos.
 */
export function parseISODate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** Data local → "AAAA-MM-DD" (sem passar por UTC). */
export function toISODateString(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** "AAAA-MM-DD" → "DD/MM/AAAA". */
export function formatDisplayDate(iso: string | undefined | null): string {
  if (!iso) return '';
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

/** Brasília = UTC−3 o ano todo (sem horário de verão desde 2019). Evita depender de Intl/timeZone no Hermes. */
const OFFSET_BRASILIA_MS = -3 * 3_600_000;
const dois = (n: number) => String(n).padStart(2, '0');

/** Instante → partes do relógio de Brasília. */
function relogioBrasilia(d: Date) {
  const b = new Date(d.getTime() + OFFSET_BRASILIA_MS);
  return {
    ano: b.getUTCFullYear(),
    mes: b.getUTCMonth() + 1,
    dia: b.getUTCDate(),
    hora: b.getUTCHours(),
    min: b.getUTCMinutes(),
  };
}

/** Hoje no fuso de Brasília, como "AAAA-MM-DD" (mesma referência do servidor). */
export function todayBrasilia(): string {
  const { ano, mes, dia } = relogioBrasilia(new Date());
  return `${ano}-${dois(mes)}-${dois(dia)}`;
}

/** Dias entre hoje (Brasília) e a data "AAAA-MM-DD". Negativo = no passado. */
export function daysFromToday(iso: string | null | undefined): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const alvo = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  const hoje = todayBrasilia();
  const base = Date.UTC(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, Number(hoje.slice(8, 10)));
  return Math.round((alvo - base) / DIA_MS);
}

/** "DD/MM/AAAA" → número ordenável AAAAMMDD (null se vazio). */
export function brDateSortKey(br: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br ?? '');
  return m ? Number(`${m[3]}${m[2]}${m[1]}`) : null;
}

/** Data/hora da API (pode vir sem fuso = UTC) → "DD/MM/AA HH:MM" em Brasília. */
export function formatDateTime(valor: string | null | undefined): string {
  if (!valor) return 'Data não informada';
  const comFuso = /(Z|[+-]\d{2}:?\d{2})$/i.test(valor) ? valor : `${valor}Z`;
  const d = new Date(comFuso);
  if (Number.isNaN(d.getTime())) return 'Data não informada';
  const r = relogioBrasilia(d);
  return `${dois(r.dia)}/${dois(r.mes)}/${String(r.ano).slice(2)} ${dois(r.hora)}:${dois(r.min)}`;
}

/** Primeiro dia do mês corrente (Brasília). */
export function firstDayOfMonthBrasilia(): string {
  return `${todayBrasilia().slice(0, 7)}-01`;
}

/** Instante da API → "agora", "há 5 min", "há 3 h", "há 2 d" (mesmos textos do site). */
export function tempoRelativo(valor: string | null | undefined, agora = Date.now()): string {
  if (!valor) return '';
  const comFuso = /(Z|[+-]\d{2}:?\d{2})$/i.test(valor) ? valor : `${valor}Z`;
  const instante = new Date(comFuso).getTime();
  if (Number.isNaN(instante)) return '';
  const minutos = Math.floor((agora - instante) / 60_000);
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  return `há ${Math.floor(horas / 24)} d`;
}

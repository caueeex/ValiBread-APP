import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Perfil } from '../types/api';

const TOKEN_KEY = '@tres_irmaos/auth_token';
const USER_KEY = '@tres_irmaos/auth_user';

export type StoredUser = { id: number; name: string; email: string; perfil: Perfil };

let tokenEmMemoria: string | null | undefined;

export async function getStoredToken(): Promise<string | null> {
  if (tokenEmMemoria !== undefined) return tokenEmMemoria;
  tokenEmMemoria = await AsyncStorage.getItem(TOKEN_KEY);
  return tokenEmMemoria;
}

export async function getStoredUser(): Promise<StoredUser | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as Partial<StoredUser>;
    // Sessões da versão antiga (sem perfil/id) não valem na API: exige novo login.
    if (typeof u.id !== 'number' || !u.perfil || !u.name) return null;
    return u as StoredUser;
  } catch {
    return null;
  }
}

export async function setAuthSession(token: string, user: StoredUser): Promise<void> {
  tokenEmMemoria = token;
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_KEY, JSON.stringify(user)],
  ]);
}

export async function clearAuthSession(): Promise<void> {
  tokenEmMemoria = null;
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

/** Lê o `exp` do JWT (sem validar assinatura — quem valida é o servidor). */
export function tokenExpirado(token: string): boolean {
  try {
    const parte = token.split('.')[1];
    if (!parte) return true;
    const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')));
    return typeof json.exp !== 'number' || json.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

import { cacheDirectory, deleteAsync, downloadAsync, readAsStringAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { isApiConfigured } from './config';
import { ApiError, authHeaders, buildUrl, handleUnauthorized, readApiError, type Params } from './http';

export const MIME_PDF = 'application/pdf';
export const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const nomeSeguro = (nome: string) => nome.replace(/[^\w.\-]+/g, '_');

/** Baixa um arquivo autenticado da API e abre o menu de compartilhamento do aparelho. */
export async function downloadAndShare(
  path: string,
  params: Params | undefined,
  fileName: string,
  mimeType: string,
): Promise<void> {
  if (!isApiConfigured()) throw new ApiError('O endereço da API não está configurado no app.', 0);
  const url = buildUrl(path, params);
  const headers = await authHeaders();

  if (Platform.OS === 'web') {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      if (response.status === 401) await handleUnauthorized();
      throw await readApiError(response);
    }
    const blob = await response.blob();
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    return;
  }

  const destino = `${cacheDirectory}${Date.now()}_${nomeSeguro(fileName)}`;
  let resultado;
  try {
    resultado = await downloadAsync(url, destino, { headers });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor para baixar o arquivo.', 0);
  }

  if (resultado.status < 200 || resultado.status >= 300) {
    let mensagem = '';
    try {
      const corpo = JSON.parse(await readAsStringAsync(destino));
      if (typeof corpo?.erro === 'string') mensagem = corpo.erro;
    } catch {
      /* corpo não é JSON */
    }
    await deleteAsync(destino, { idempotent: true });
    if (resultado.status === 401) await handleUnauthorized();
    throw new ApiError(
      mensagem ||
        (resultado.status === 403
          ? 'Seu perfil não tem permissão para baixar este arquivo.'
          : 'Não foi possível gerar o arquivo.'),
      resultado.status,
    );
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new ApiError('O compartilhamento de arquivos não está disponível neste aparelho.', 0);
  }
  await Sharing.shareAsync(destino, { mimeType, dialogTitle: fileName });
}

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';
import styled, { useTheme } from 'styled-components/native';
import { Button } from '../components/Button';
import { acordarAssistente } from '../services/assistente';
import { getStoredToken } from '../services/authStorage';
import { CHATBOT_URL } from '../services/config';
import { downloadAndShare, MIME_PDF, MIME_XLSX } from '../services/download';
import { errorMessage } from '../services/http';
import type { BotDocumento, BotOption, BotResponse } from '../types/api';

const Container = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-horizontal: ${({ theme }) => theme.spacing(4)}px;
  padding-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const Title = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 18px;
  font-weight: 800;
`;

const Status = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 12px;
  margin-top: 2px;
`;

const Bubble = styled.View<{ $bot: boolean }>`
  max-width: 92%;
  align-self: ${({ $bot }) => ($bot ? 'flex-start' : 'flex-end')};
  background-color: ${({ theme, $bot }) => ($bot ? theme.colors.surfaceElevated : theme.colors.primaryMuted)};
  border-width: 1px;
  border-color: ${({ theme, $bot }) => ($bot ? theme.colors.border : theme.colors.primary)};
  border-radius: ${({ theme }) => theme.radii.lg}px;
  padding: ${({ theme }) => theme.spacing(3)}px;
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const BubbleText = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 15px;
  line-height: 22px;
`;

const Chips = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing(2)}px;
  margin-bottom: ${({ theme }) => theme.spacing(4)}px;
`;

const Chip = styled.Pressable`
  padding-vertical: 8px;
  padding-horizontal: 12px;
  border-radius: 999px;
  background-color: ${({ theme }) => theme.colors.surface};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
`;

const ChipLabel = styled.Text`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 14px;
  font-weight: 700;
`;

const Footer = styled.View`
  padding: ${({ theme }) => theme.spacing(3)}px;
  border-top-width: 1px;
  border-top-color: ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const Field = styled(TextInput)`
  flex: 1;
  min-height: 44px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.radii.md}px;
  padding-horizontal: ${({ theme }) => theme.spacing(3)}px;
  font-size: 15px;
`;

type Message = {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  options?: BotOption[];
  exportacao?: BotDocumento;
};

type ChatStatus = 'connecting' | 'ready' | 'waiting' | 'offline' | 'denied';
type ErrorCode = 'sessao_invalida' | 'sem_permissao' | 'temporariamente_indisponivel';

/** Mesmas mensagens do site. */
const ERROS: Record<ErrorCode, string> = {
  sessao_invalida: 'Sua sessão não permite abrir o assistente. Entre novamente para continuar.',
  sem_permissao: 'Apenas administradores e gerentes podem usar o assistente.',
  temporariamente_indisponivel: 'O assistente está temporariamente indisponível. Tente novamente.',
};

const STATUS: Record<ChatStatus, string> = {
  connecting: 'Conectando…',
  ready: 'Online',
  waiting: 'Respondendo…',
  offline: 'Desconectado',
  denied: 'Acesso não permitido',
};

const RESPOSTA_TIMEOUT_MS = 30_000;
// No plano gratuito do Render, o serviço dorme sem uso e leva de 20 s a 1 min para acordar.
const CONEXAO_TIMEOUT_MS = 75_000;
const AVISO_INICIANDO_MS = 4_000;
/** O servidor só aceita números de até 6 dígitos ou "*". */
const COMANDO_VALIDO = /^(\d{1,6}|\*)$/;

let seq = 0;
const nid = () => `${Date.now()}-${++seq}`;

const mimeDoArquivo = (nome: string) => (nome.toLowerCase().endsWith('.pdf') ? MIME_PDF : MIME_XLSX);

export function ChatbotScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const socketRef = useRef<Socket | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ChatStatus>('connecting');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [baixando, setBaixando] = useState<number | null>(null);
  const [iniciando, setIniciando] = useState(false);

  useEffect(() => {
    let ativo = true;
    let socket: Socket | null = null;
    let timerConexao: ReturnType<typeof setTimeout> | undefined;
    let timerAviso: ReturnType<typeof setTimeout> | undefined;
    const limparEspera = () => {
      clearTimeout(timeoutRef.current);
      clearTimeout(timerConexao);
      clearTimeout(timerAviso);
      setIniciando(false);
    };
    const falhar = (mensagem: string, proximo: ChatStatus) => {
      limparEspera();
      setNotice(mensagem);
      setStatus(proximo);
    };

    (async () => {
      setStatus('connecting');
      setNotice('');
      setIniciando(false);
      const token = await getStoredToken();
      if (!ativo) return;
      if (!token) return falhar(ERROS.sessao_invalida, 'denied');
      if (!CHATBOT_URL) return falhar('O endereço do assistente não está configurado no app.', 'offline');

      acordarAssistente();
      socket = io(CHATBOT_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
        // Antes era 8 s: o chat desistia enquanto o serviço ainda acordava.
        timeout: CONEXAO_TIMEOUT_MS - 5_000,
        // No Android/iOS o WebSocket envia Origin = endereço do próprio servidor do assistente.
        // Esse endereço precisa estar em WEB_ALLOWED_ORIGINS no servidor do chatbot.
        extraHeaders: { origin: CHATBOT_URL },
      });
      socketRef.current = socket;

      timerAviso = setTimeout(() => setIniciando(true), AVISO_INICIANDO_MS);
      timerConexao = setTimeout(() => {
        socket?.disconnect();
        falhar('O assistente demorou para conectar. Tente reconectar em instantes.', 'offline');
      }, CONEXAO_TIMEOUT_MS);

      socket.on('connect', () => {
        clearTimeout(timerConexao);
        clearTimeout(timerAviso);
        setIniciando(false);
        setStatus('ready');
      });
      socket.on('bot_message', (r: BotResponse) => {
        limparEspera();
        setMessages((prev) => [
          ...prev,
          { id: nid(), sender: 'bot', text: r.message, options: r.options, exportacao: r.exportacao },
        ]);
        setStatus('ready');
      });
      socket.on('connect_error', (err: Error & { data?: { codigo?: ErrorCode } }) => {
        const codigo = err.data?.codigo;
        if (codigo === 'sessao_invalida' || codigo === 'sem_permissao') falhar(ERROS[codigo], 'denied');
        else falhar('Não foi possível conectar ao assistente. Verifique a conexão e tente reconectar.', 'offline');
      });
      socket.on('bot_error', ({ codigo }: { codigo?: ErrorCode }) => {
        const msg = codigo ? ERROS[codigo] : ERROS.temporariamente_indisponivel;
        falhar(msg, codigo === 'temporariamente_indisponivel' ? 'ready' : 'denied');
      });
      socket.on('disconnect', () => {
        setStatus((s) => (s === 'denied' ? s : 'offline'));
        setNotice((n) => n || 'A conexão com o assistente foi encerrada.');
      });
    })();

    return () => {
      ativo = false;
      limparEspera();
      socket?.removeAllListeners();
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages, status]);

  const enviar = useCallback(
    (comando: string, rotulo?: string) => {
      const texto = comando.trim();
      const socket = socketRef.current;
      if (!texto || status !== 'ready' || !socket?.connected) return;
      if (!COMANDO_VALIDO.test(texto)) {
        setNotice('Digite o número de uma opção ou toque em um botão.');
        return;
      }
      setNotice('');
      setDraft('');
      setMessages((prev) => [...prev, { id: nid(), sender: 'user', text: rotulo ?? texto }]);
      setStatus('waiting');
      timeoutRef.current = setTimeout(() => {
        setNotice('O assistente demorou para responder. Tente novamente.');
        setStatus('ready');
      }, RESPOSTA_TIMEOUT_MS);
      socket.emit('user_input', texto);
    },
    [status],
  );

  const baixar = async (doc: BotDocumento) => {
    setBaixando(doc.id_export);
    try {
      await downloadAndShare(
        `/api/chatbot/exports/${doc.id_export}/download`,
        undefined,
        doc.nome_arquivo,
        mimeDoArquivo(doc.nome_arquivo),
      );
    } catch (e) {
      Alert.alert('Relatório', errorMessage(e, 'Não foi possível baixar o relatório.'));
    } finally {
      setBaixando(null);
    }
  };

  const ultimoBot = [...messages].reverse().find((m) => m.sender === 'bot');
  const podeEnviar = status === 'ready';

  return (
    <Container edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header>
          <View>
            <Title>Assistente de Estoque</Title>
            <Status accessibilityLiveRegion="polite">{STATUS[status]}</Status>
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Fechar assistente"
            hitSlop={10}
          >
            <Ionicons name="close" size={26} color={theme.colors.text} />
          </Pressable>
        </Header>

        <ScrollView ref={scrollRef} style={{ flex: 1, paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
          {messages.map((m) => (
            <Bubble key={m.id} $bot={m.sender === 'bot'}>
              <BubbleText selectable>{m.text}</BubbleText>
              {m.exportacao ? (
                <View style={{ marginTop: 10 }}>
                  <Button
                    title={`Baixar ${m.exportacao.nome_arquivo.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Excel'}`}
                    variant="secondary"
                    loading={baixando === m.exportacao.id_export}
                    disabled={baixando !== null}
                    onPress={() => baixar(m.exportacao!)}
                    icon={<Ionicons name="download-outline" size={18} color={theme.colors.primary} />}
                  />
                </View>
              ) : null}
            </Bubble>
          ))}

          {ultimoBot?.options?.length && podeEnviar ? (
            <Chips>
              {ultimoBot.options.map((o) => (
                <Chip
                  key={o.key}
                  onPress={() => enviar(o.key, o.label)}
                  accessibilityRole="button"
                  accessibilityLabel={`${o.key}: ${o.label}`}
                >
                  <ChipLabel>
                    {o.key === '*' || o.key === '0' ? o.label : `${o.key}. ${o.label}`}
                  </ChipLabel>
                </Chip>
              ))}
            </Chips>
          ) : null}

          {status === 'connecting' || status === 'waiting' ? (
            <View style={{ marginVertical: 12, alignItems: 'center', gap: 8 }}>
              <ActivityIndicator color={theme.colors.primary} />
              {status === 'connecting' && iniciando ? (
                <BubbleText accessibilityLiveRegion="polite" style={{ color: theme.colors.textMuted, fontSize: 13, textAlign: 'center' }}>
                  O assistente estava em espera e está iniciando. Isso pode levar até 1 minuto…
                </BubbleText>
              ) : null}
            </View>
          ) : null}

          {notice ? (
            <View style={{ marginBottom: 16, gap: 10 }}>
              <BubbleText accessibilityRole="alert" style={{ color: theme.colors.danger, fontSize: 14 }}>
                {notice}
              </BubbleText>
              {status === 'offline' ? (
                <Button title="Tentar novamente" variant="secondary" onPress={() => setAttempt((a) => a + 1)} />
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <Footer>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Field
              value={draft}
              onChangeText={setDraft}
              placeholder="Número da opção ou *"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
              maxLength={6}
              editable={podeEnviar}
              returnKeyType="send"
              onSubmitEditing={() => enviar(draft)}
              accessibilityLabel="Código da opção"
            />
            <Pressable
              onPress={() => enviar(draft)}
              disabled={!podeEnviar || !draft.trim()}
              accessibilityRole="button"
              accessibilityLabel="Enviar"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.colors.primary,
                opacity: !podeEnviar || !draft.trim() ? 0.5 : 1,
              }}
            >
              <Ionicons name="send" size={20} color={theme.colors.fabIcon} />
            </Pressable>
          </View>
        </Footer>
      </KeyboardAvoidingView>
    </Container>
  );
}

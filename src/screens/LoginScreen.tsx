import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import styled from 'styled-components/native';
import { AppTextInput } from '../components/AppTextInput';
import { Button } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { useAuth } from '../context/AuthContext';
import { fetchCadastroPublico, registerRequest } from '../services/api';
import { ApiError, errorMessage } from '../services/http';

function alertaErro(contexto: 'login' | 'register', err: unknown) {
  const semConexao = err instanceof ApiError && err.status === 0;
  Alert.alert(
    semConexao ? 'Sem conexão' : contexto === 'register' ? 'Não foi possível cadastrar' : 'Não foi possível entrar',
    errorMessage(err),
  );
}

const Screen = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Brand = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 1.2px;
  text-align: center;
`;

const Sub = styled.Text`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 15px;
  text-align: center;
  margin-top: ${({ theme }) => theme.spacing(2)}px;
  margin-bottom: ${({ theme }) => theme.spacing(8)}px;
`;

const Card = styled.View`
  background-color: ${({ theme }) => theme.colors.surfaceElevated};
  border-radius: ${({ theme }) => theme.radii.xl}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  padding: ${({ theme }) => theme.spacing(5)}px;
  gap: ${({ theme }) => theme.spacing(4)}px;
  shadow-color: #000000;
  shadow-offset: 0px 6px;
  shadow-opacity: 0.35;
  shadow-radius: 12px;
  elevation: 8;
`;

const LinkButton = styled(Pressable)`
  padding-vertical: ${({ theme }) => theme.spacing(2)}px;
  align-self: center;
`;

const LinkLabel = styled.Text`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 14px;
  font-weight: 600;
`;

export function LoginScreen() {
  const { login } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmSenha, setConfirmSenha] = useState('');
  const [loading, setLoading] = useState(false);
  /** O servidor decide se o cadastro público está aberto (fechado em produção). */
  const [cadastroAberto, setCadastroAberto] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchCadastroPublico()
      .then((aberto) => {
        if (!cancelled) setCadastroAberto(aberto);
      })
      .catch(() => {
        if (!cancelled) setCadastroAberto(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmitLogin = async () => {
    if (!email.trim() || !senha) {
      Alert.alert('Atenção', 'Informe e-mail e senha.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), senha);
    } catch (err: unknown) {
      alertaErro('login', err);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitRegister = async () => {
    if (!nome.trim()) {
      Alert.alert('Atenção', 'Informe seu nome.');
      return;
    }
    if (!email.trim() || !senha) {
      Alert.alert('Atenção', 'Informe e-mail e senha.');
      return;
    }
    if (senha.length < 6) {
      Alert.alert('Atenção', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmSenha) {
      Alert.alert('Atenção', 'As senhas não coincidem.');
      return;
    }
    setLoading(true);
    try {
      await registerRequest(nome.trim(), email.trim(), senha);
    } catch (err: unknown) {
      alertaErro('register', err);
      setLoading(false);
      return;
    }
    try {
      await login(email.trim(), senha);
    } catch (err: unknown) {
      Alert.alert(
        'Conta criada',
        `Seu cadastro foi concluído, mas não foi possível entrar automaticamente.\n\n${errorMessage(err)}`,
        [{ text: 'OK', onPress: () => setMode('login') }],
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setMode((m) => (m === 'login' ? 'register' : 'login'));
    setConfirmSenha('');
    if (mode === 'register') setNome('');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={24}
    >
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
            paddingVertical: 24,
          }}
        >
          <FadeInView>
            <Brand>3IRMÃOS</Brand>
            <Sub>Gestão de estoque e validade.</Sub>
            <Card>
              {mode === 'register' ? (
                <AppTextInput
                  label="Nome"
                  placeholder="Seu nome"
                  value={nome}
                  onChangeText={setNome}
                  autoCapitalize="words"
                />
              ) : null}
              <AppTextInput
                label="E-mail"
                placeholder="seu@email.com"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />
              <AppTextInput
                label="Senha"
                placeholder="••••••••"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry
              />
              {mode === 'register' ? (
                <>
                  <AppTextInput
                    label="Confirmar senha"
                    placeholder="••••••••"
                    value={confirmSenha}
                    onChangeText={setConfirmSenha}
                    secureTextEntry
                  />
                </>
              ) : null}
              {loading ? (
                <ActivityIndicator />
              ) : mode === 'login' ? (
                <Button title="Entrar" onPress={onSubmitLogin} />
              ) : (
                <Button title="Cadastrar" onPress={onSubmitRegister} />
              )}
              {cadastroAberto || mode === 'register' ? (
                <LinkButton onPress={toggleMode} disabled={loading}>
                  <LinkLabel>
                    {mode === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tenho conta — entrar'}
                  </LinkLabel>
                </LinkButton>
              ) : (
                <Sub style={{ marginTop: 0, marginBottom: 0, fontSize: 13 }}>
                  Não tem conta? Solicite ao Administrador.
                </Sub>
              )}
            </Card>
          </FadeInView>
        </ScrollView>
      </Screen>
    </KeyboardAvoidingView>
  );
}

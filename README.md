# 3IRMÃOS — App de gestão de estoque

Aplicativo mobile em **React Native (Expo)** do sistema **ValiBread**. Ele usa a **mesma API e o mesmo assistente do site**, então os números, as regras de negócio e as permissões são os mesmos nos dois.

## Como funciona

```
App mobile ──HTTP──▶ API Express do ValiBread (porta 3000) ──▶ Supabase
           └─WebSocket─▶ Servidor do assistente (porta 3002) ──┘
```

O app **não acessa o Supabase diretamente** e não guarda nenhuma chave do banco. Login, permissões por perfil e regras de estoque ficam no servidor.

## Requisitos

- [Node.js](https://nodejs.org/) (LTS)
- O repositório **ValiBread** rodando: API (`backend`) e assistente (`chatbot`)
- App **Expo Go** no celular, ou um emulador Android / simulador iOS

## Como rodar

### 1. Servidor (repositório ValiBread)

No arquivo `ValiBread/backend/.env`, além de `SUPABASE_URL`, `SUPABASE_KEY` e `JWT_SECRET`, inclua em `WEB_ALLOWED_ORIGINS` o endereço do assistente na rede:

```env
WEB_ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080,http://SEU_IP:3002
```

O WebSocket do Android e do iOS envia como `Origin` o endereço do próprio servidor do assistente. Sem essa linha, o assistente recusa o app. As chamadas HTTP comuns não dependem dessa configuração.

Depois, na raiz do ValiBread, rode `npm start`.

### 2. App

```bash
cp .env.example .env   # preencha EXPO_PUBLIC_API_URL com o IP da máquina (não use localhost no celular)
npm install
npx expo start --clear
```

| Comando | Descrição |
|--------|------------|
| `npm start` | Inicia o Expo |
| `npm run android` / `npm run ios` | Abre no emulador ou simulador |
| `npm run build:apk` | Gera o APK (EAS) |

> **Nunca** coloque `SUPABASE_KEY`, `JWT_SECRET` ou outras chaves no `.env` do app. Toda variável `EXPO_PUBLIC_*` vai para dentro do APK.

## Perfis (mesma regra do site)

| | Operador | Gerente / Administrador |
|---|---|---|
| Consulta de estoque (aba Estoque/Inventário) | Sim | Sim |
| Dashboard, alertas e relatórios | — | Sim |
| Assistente (chat) | — | Sim |

O cadastro pelo app cria sempre uma conta **Operador**. O link de cadastro só aparece quando o servidor permite o cadastro público. Em produção, ele fica fechado por padrão e as contas são criadas pelo Administrador no site.

## Funcionalidades

- **Dashboard:** pacotes ativos, aguardando expedição, validade próxima e vencidos; alertas recentes; validade por faixa em barras ("A vencer", com a faixa "Vencidos no mês", e "Vencidos" por dias de atraso); total de entradas e saídas do mês; prioridade FEFO; atualização automática a cada 60 s.
- **Alertas (aba própria, com contador):** calculados na hora pelo servidor (`/api/notificacoes`), com a mesma regra dos cards do dashboard: lotes vencidos e a vencer, estoque baixo, leitor RFID sem sinal e cadastros do leitor aguardando confirmação. Resumo em pacotes, filtros e controle de lidos: o contador da aba mostra só os não lidos, e o que já foi lido fica salvo por usuário no aparelho.
- **Popup de validade:** uma vez por sessão, com os lotes vencidos e os que vencem em até 7 dias.
- **Filtros:** produto, lote, etiqueta RFID, fabricação e validade.
- **Inventário:** quantidade de cada pacote, ordenação (validade, fabricação ou produto) e paginação.
- **Relatórios:** tipo (entradas, saídas, transferências, perdas) e período livre; prévia com quantidade e total de unidades, **PDF** e **Excel**.
- **Assistente:** os mesmos menus do site, com exportação em PDF ou Excel. Espera até 1 minuto o serviço acordar (plano gratuito do Render) e já o acorda quando o dashboard abre.
- **Tema claro / escuro.**

## Estrutura (`src/`)

```
src/
├── components/   # UI: filtros, inventário, gráficos, alertas, relatórios
├── context/      # Auth (perfil), filtros, tema
├── hooks/        # useDashboard, useInventory, useProdutos, useNotificacoes, useExpiryAlerts
├── navigation/   # Abas e telas por perfil
├── screens/      # Login, Dashboard, Alertas, Inventário, Assistente
├── services/     # config, http (API), download (PDF/Excel), api, assistente
├── types/        # Contratos da API do ValiBread
└── utils/        # Datas (fuso de Brasília), validade e formatação de números
```

## Licença

Projeto privado (`"private": true` no `package.json`).

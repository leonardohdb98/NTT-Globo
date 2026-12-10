# Painel de Operação de Alarmes · Projeto Globo / NTT DATA

Site estático (Netlify) com login e banco de dados no Supabase.

- O site abre numa **tela de login**: só entra quem tem e-mail e senha cadastrados no Supabase. Sem login, nem a página nem os dados ficam acessíveis.
- Depois de entrar, os **administradores** veem o botão **Editar**. Ele libera **Carregar dados** (planilha .xlsx + log .csv, publicados na hora para todos) e **Exportar PDF** (relatório com as 4 abas).
- Usuários comuns só visualizam.
- **▶ Apresentação** coloca o painel em tela cheia, sem o menu, e recarrega os dados sozinho a cada 1 minuto. É para deixar numa TV. Para sair, use Esc ou "■ Sair da apresentação".
- Abas: **Visão geral**, **Semanal**, **Por dia**, **Hosts ofensores**, **Problemas reconhecidos** e **Próximos passos** (resultado do ping dos hosts: UP × DOWN, motivos de falha e ações sugeridas).

```
globo-netops-dashboard/
├── index.html          → o painel
├── config.js           → URL e chave pública do Supabase (preencher)
├── ntt-login.js        → tela de login padrão NTT (não editar; é o mesmo em todas as aplicações)
├── logo-nttdata.png    → (você adiciona) logo oficial para a tela de login
├── netlify.toml        → configuração do Netlify
└── supabase/
    ├── auth.sql        → login padrão: perfis, aprovação, senhas (rodar 1º)
    └── schema.sql      → tabelas do painel (rodar 2º)
```

---

## 1. Supabase

1. Crie um projeto em https://supabase.com, ou use o que você já tem.
2. No **SQL Editor**, rode **nesta ordem**, cada um inteiro:
   1. `supabase/auth.sql` → tela de login padrão NTT (usuários, aprovação, senhas)
   2. `supabase/schema.sql` → dados do painel
3. Em **Authentication → Sign In / Providers → Email**:
   - **Allow new users to sign up: LIGADO.** Sem isso, o botão "Primeiro acesso? Criar usuário" não funciona. Quem se cadastra fica **pendente** e não vê nada até um administrador aprovar.
   - **Confirm email: DESLIGADO** (recomendado). A aprovação do administrador já libera o acesso. Se preferir deixar ligado, configure um SMTP (item 5).
4. Em **Authentication → URL Configuration**:
   - **Site URL:** o endereço do site no Netlify (ex.: `https://seu-site.netlify.app`)
   - **Redirect URLs:** adicione `https://seu-site.netlify.app/**`. É usado pelo link de "Esqueci minha senha".
5. **E-mails (opcional, mas recomendado):** o envio de e-mail padrão do Supabase só entrega para membros do time do projeto e tem limite baixo. Para o "Esqueci minha senha" chegar a qualquer pessoa, configure um SMTP próprio em **Authentication → Emails → SMTP Settings**. Sem isso, um administrador redefine a senha pelo painel **Usuários**.
6. Copie a **Project URL** e a **chave pública** (anon / publishable) em **Project Settings → API**.

### Usuários e administradores
- **Já existiam usuários?** O `auth.sql` migrou todos como **aprovados**. Quem estava na tabela `admins` virou **administrador**.
- **Projeto novo:** crie a sua conta pela tela ("Primeiro acesso? Criar usuário") e se promova a administrador rodando no SQL Editor:
  ```sql
  update public.perfis set status = 'aprovado', papel = 'admin', aprovado_em = now() where email = 'seu.email@global.ntt';
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = 'seu.email@global.ntt';
  ```
- **No dia a dia:** clique em **Editar → Usuários**. Lá você aprova ou recusa pedidos, bloqueia, torna administrador e redefine senhas. O número de pedidos pendentes aparece no botão Editar.
- **Cada pessoa:** clica no próprio nome de usuário no topo da página para **trocar a senha**.

### Logo
Coloque o arquivo oficial do logo como **`logo-nttdata.png`** na pasta do site (de preferência a versão branca, com fundo transparente). Enquanto ele não estiver lá, a tela mostra um selo "NTT DATA" em texto.

## 2. config.js

Abra o `config.js` e cole os dois valores:

```js
supabaseUrl: 'https://abcdefghijkl.supabase.co',
supabaseAnonKey: 'eyJhbGciOi...',
```

A chave pública pode ficar no site, porque quem protege os dados são as regras do `schema.sql`: sem login, o Supabase não entrega nenhum dado.
**Nunca** use a chave `service_role` / `secret` aqui.

## 3. Netlify

**Opção A: arrastar e soltar**
1. Entre em https://app.netlify.com → **Add new site → Deploy manually**.
2. Arraste a pasta `globo-netops-dashboard` inteira.

**Opção B: pelo Git**
1. Suba a pasta para um repositório no GitHub.
2. No Netlify: **Add new site → Import an existing project** e escolha o repositório.
3. Deixe o build command vazio. O publish directory já vem do `netlify.toml`.

> ⚠️ Se você publicar dentro do site que já existe (globonetops-ntt), **o conteúdo atual dele será substituído**.
> Para manter os dois, crie um site novo ou coloque esta pasta como subpasta do projeto atual (por exemplo, `/painel-alarmes/`).

## 4. Primeira carga de dados

1. Abra o site e entre com o e-mail e a senha de um administrador.
2. Clique em **Editar** e depois em **Carregar dados**. Selecione a planilha e o log **juntos**; também dá para arrastar os dois arquivos para a página enquanto o modo de edição estiver ligado.
3. Confira a prévia na tela e clique em **Publicar**.

Para atualizar depois, repita o mesmo processo com os arquivos novos:

- Dias com a mesma data são atualizados.
- Alarmes com o mesmo Event ID não se repetem.
- Dias e alarmes novos são somados ao que já existe.

### Formato esperado dos arquivos
- **Planilha (.xlsx)**: uma linha de cabeçalho com `Data`, `Semana`, `Devices Antes`, `Devices Depois` e `Alertas fechados no dia`. Pode ter várias abas; o painel junta todas. Outros textos do cabeçalho aparecem como "Observação da planilha".
- **Log (.csv)**, separado por `;` ou `,`, com as colunas `Data e hora`, `Event ID`, `Host`, `Trigger`, `Resultado` e `Operador`. Só entram as linhas com Resultado = `fechado`.
- **Ping (.csv)**, exportado da tela "Ping dos hosts · Zabbix", com as colunas `status;nome;host;endereco;enviados;recebidos;perda;rtt_min;rtt_med;rtt_max;tipo_interface;disp_zabbix;erro;quando`. O painel reconhece esse arquivo sozinho. Cada carga **substitui** a coleta anterior. Se o nome do arquivo tiver a data, como `ping_20261127_105750.csv`, ela aparece como horário da coleta.

- **Problemas reconhecidos (.csv)**: a exportação dos problemas com ack ainda abertos no Zabbix, com as colunas `eventid;host;problema;severidade;data_inicio;duracao;data_primeiro_ack;data_ultimo_ack;qtd_acks;ultimo_ack_msg`. O painel reconhece o arquivo sozinho, e cada carga **substitui** a lista anterior. O horário da posição é calculado a partir de `data_inicio` + `duracao`.

### Ajustes
Em **Editar → Ajustes** você informa os alertas resolvidos fora da planilha. Eles são somados ao total da Visão geral. Hoje são os 201 que estavam em análise com o filtro desabilitado.

## 5. Já tinha rodado uma versão anterior?

Rode o `auth.sql` e depois o `schema.sql` de novo. Nenhum dado é apagado: os usuários atuais viram perfis aprovados e a leitura passa a exigir acesso aprovado. Também faça os ajustes dos itens 1.3 e 1.4 (ligar o cadastro e configurar as URLs).

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| "Configure o arquivo config.js…" | Preencha a URL e a chave no `config.js`. |
| "Usuário ou senha inválidos." | Confira o usuário ou o e-mail. Um admin pode redefinir a senha em Editar → Usuários. |
| "Seu acesso está aguardando a aprovação…" | Um administrador precisa aprovar em Editar → Usuários. |
| "O cadastro está desativado…" | Ligue **Allow new users to sign up** (item 1.3). |
| "O banco ainda não tem a estrutura de login" | Rode o `supabase/auth.sql`. |
| O link de "Esqueci minha senha" não chega | Configure o SMTP (item 1.5) ou peça a um admin para redefinir a senha. |
| Entrei, mas não aparece o botão "Editar" | O usuário não é administrador. Um admin pode promover em Editar → Usuários → Tornar admin. |
| "Erro ao publicar … tabela admins" | Mesmo caso acima. |
| "Não foi possível carregar os dados" / "Could not find the table… in the schema cache" | Rode o `schema.sql` inteiro no projeto certo (o da URL do `config.js`). |

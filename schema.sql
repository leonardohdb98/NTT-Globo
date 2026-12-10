-- =====================================================================
-- Painel de Operação de Alarmes · Projeto Globo / NTT DATA
-- Ordem: 1º auth.sql (login padrão NTT)  ·  2º este arquivo.
-- Rode cada um inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (é idempotente).
-- =====================================================================

-- 1) Métricas diárias (vem da planilha Excel)
create table if not exists public.metricas_diarias (
  data              date primary key,
  semana            text not null,
  devices_antes     integer,
  devices_depois    integer,
  alertas_fechados  integer not null default 0,
  atualizado_em     timestamptz not null default now()
);

-- 2) Alarmes fechados (vem do log CSV de resolução)
create table if not exists public.eventos_fechados (
  event_id      text primary key,
  data_hora     timestamptz,
  dia           date not null,
  hora          smallint,
  host          text not null,
  trigger       text,
  operador      text,
  atualizado_em timestamptz not null default now()
);
create index if not exists eventos_fechados_dia_idx  on public.eventos_fechados (dia);
create index if not exists eventos_fechados_host_idx on public.eventos_fechados (host);

-- 3) Metadados do painel (uma linha só)
create table if not exists public.painel_meta (
  id                int primary key default 1 check (id = 1),
  notas             jsonb not null default '[]'::jsonb,
  erros             integer not null default 0,
  arquivo_planilha  text,
  arquivo_log       text,
  atualizado_em     timestamptz not null default now(),
  atualizado_por    text
);
insert into public.painel_meta (id) values (1) on conflict (id) do nothing;
alter table public.painel_meta add column if not exists extra_resolvidos  integer not null default 0;
alter table public.painel_meta add column if not exists extra_descricao   text;
alter table public.painel_meta add column if not exists ping_arquivo      text;
alter table public.painel_meta add column if not exists ping_coletado_em  timestamptz;

-- 3b) Última coleta de ping dos hosts (aba "Próximos passos"). Cada carga substitui a anterior.
create table if not exists public.ping_hosts (
  id              bigint generated always as identity primary key,
  status          text not null,
  nome            text,
  host            text not null,
  endereco        text,
  enviados        integer,
  recebidos       integer,
  perda           numeric,
  rtt_min         numeric,
  rtt_med         numeric,
  rtt_max         numeric,
  tipo_interface  text,
  disp_zabbix     text,
  erro            text,
  quando          text,
  carregado_em    timestamptz not null default now()
);
create index if not exists ping_hosts_status_idx on public.ping_hosts (status);

-- 3c) Problemas reconhecidos (ack) ainda abertos no Zabbix (aba "Problemas reconhecidos"). Cada carga substitui a anterior.
alter table public.painel_meta add column if not exists probs_arquivo     text;
alter table public.painel_meta add column if not exists probs_coletado_em timestamptz;
create table if not exists public.problemas_reconhecidos (
  eventid         text primary key,
  host            text not null,
  problema        text,
  severidade      text,
  data_inicio     timestamptz,
  duracao_seg     bigint,
  primeiro_ack    timestamptz,
  ultimo_ack      timestamptz,
  qtd_acks        integer,
  ultimo_ack_msg  text,
  carregado_em    timestamptz not null default now()
);
create index if not exists problemas_reconhecidos_host_idx on public.problemas_reconhecidos (host);

-- 4) Permissões vêm do auth.sql: public.is_aprovado() (ver) e public.is_admin() (editar).
do $$ begin
  if to_regprocedure('public.is_aprovado()') is null then
    raise exception 'Rode primeiro o arquivo auth.sql (login padrão NTT).';
  end if;
end $$;

-- 5) Segurança em nível de linha (RLS)
alter table public.metricas_diarias enable row level security;
alter table public.eventos_fechados enable row level security;
alter table public.painel_meta      enable row level security;
alter table public.ping_hosts       enable row level security;
alter table public.problemas_reconhecidos enable row level security;

revoke all on public.metricas_diarias, public.eventos_fechados, public.painel_meta, public.ping_hosts, public.problemas_reconhecidos from anon;
grant select on public.metricas_diarias, public.eventos_fechados, public.painel_meta, public.ping_hosts, public.problemas_reconhecidos to authenticated;
grant insert, update, delete on public.metricas_diarias, public.eventos_fechados, public.painel_meta, public.ping_hosts, public.problemas_reconhecidos to authenticated;

do $$
declare t text;
begin
  foreach t in array array['metricas_diarias','eventos_fechados','painel_meta','ping_hosts','problemas_reconhecidos'] loop
    execute format('drop policy if exists "leitura" on public.%I', t);
    execute format('drop policy if exists "escrita_admin" on public.%I', t);

    -- LEITURA: só usuários com acesso APROVADO por um administrador.
    execute format('create policy "leitura" on public.%I for select to authenticated using (public.is_aprovado())', t);

    -- ESCRITA: só administradores.
    execute format('create policy "escrita_admin" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- =====================================================================
-- 6) Usuários: cada pessoa pede acesso na tela de login ("Primeiro acesso? Criar usuário").
--    Um administrador aprova em Editar > Usuários. Detalhes no auth.sql.
-- =====================================================================

-- 7) Os 201 alertas que estavam em análise (filtro desabilitado) foram resolvidos:
--    entram no total da Visão geral. Depois dá para mudar em "Editar" > "Ajustes".
update public.painel_meta
   set extra_resolvidos = 201,
       extra_descricao  = 'alertas em análise (filtro desabilitado) resolvidos'
 where id = 1 and extra_resolvidos = 0;

-- Atualiza o cache da API do Supabase com as tabelas novas
notify pgrst, 'reload schema';

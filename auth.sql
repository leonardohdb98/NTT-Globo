-- =====================================================================
-- NTT Login · estrutura de acesso padrão (Supabase)
-- Rode este arquivo inteiro no SQL Editor ANTES do schema da aplicação.
-- Pode rodar de novo sem problema (é idempotente).
--
-- Regras:
--   • Qualquer pessoa pode pedir acesso ("Primeiro acesso? Criar usuário").
--   • O pedido entra como PENDENTE e não enxerga nenhum dado.
--   • Só um administrador aprova, recusa, bloqueia ou torna alguém admin.
--   • As tabelas da aplicação devem usar public.is_aprovado() para leitura
--     e public.is_admin() para escrita.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1) Perfil de cada usuário ------------------------------------------------
create table if not exists public.perfis (
  id            uuid primary key references auth.users (id) on delete cascade,
  usuario       text not null unique check (usuario ~ '^[a-z0-9._-]{3,30}$'),
  nome          text,
  email         text,
  status        text not null default 'pendente' check (status in ('pendente','aprovado','rejeitado','bloqueado')),
  papel         text not null default 'leitor'   check (papel  in ('leitor','admin')),
  criado_em     timestamptz not null default now(),
  aprovado_por  uuid,
  aprovado_em   timestamptz,
  atualizado_em timestamptz not null default now()
);
create index if not exists perfis_status_idx on public.perfis (status);

-- Tabela antiga de administradores (mantida por compatibilidade)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email   text
);

-- 2) Nome de usuário a partir do cadastro ----------------------------------
create or replace function public._usuario_livre(base text, uid uuid)
returns text language plpgsql set search_path = public as $$
declare u text := lower(coalesce(base, ''));
begin
  u := regexp_replace(u, '[^a-z0-9._-]', '', 'g');
  if length(u) < 3 then u := 'u' || substr(replace(uid::text, '-', ''), 1, 8); end if;
  u := left(u, 30);
  if exists (select 1 from public.perfis where usuario = u and id <> uid) then
    u := left(u, 25) || '-' || substr(replace(uid::text, '-', ''), 1, 4);
  end if;
  return u;
end $$;

-- 3) Todo usuário novo do Supabase ganha um perfil PENDENTE -----------------
create or replace function public._novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, usuario, nome, email)
  values (
    new.id,
    public._usuario_livre(coalesce(new.raw_user_meta_data->>'usuario', split_part(new.email, '@', 1)), new.id),
    nullif(trim(new.raw_user_meta_data->>'nome'), ''),
    lower(new.email)
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ntt_novo_usuario on auth.users;
create trigger ntt_novo_usuario after insert on auth.users
  for each row execute function public._novo_usuario();

-- 4) Usuários que já existiam: entram como APROVADOS (foram criados pelo admin)
insert into public.perfis (id, usuario, email, status, papel, aprovado_em)
select u.id,
       public._usuario_livre(split_part(u.email, '@', 1), u.id),
       lower(u.email),
       'aprovado',
       case when exists (select 1 from public.admins a where a.user_id = u.id) then 'admin' else 'leitor' end,
       now()
from auth.users u
where not exists (select 1 from public.perfis p where p.id = u.id)
order by u.created_at;

-- 5) Funções de permissão ----------------------------------------------------
create or replace function public.is_aprovado()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and status = 'aprovado');
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and status = 'aprovado' and papel = 'admin')
      or exists (select 1 from public.admins a join public.perfis p on p.id = a.user_id
                 where a.user_id = auth.uid() and p.status = 'aprovado');
$$;

-- Login por nome de usuário (a tela aceita usuário ou e-mail)
create or replace function public.email_do_usuario(p_usuario text)
returns text language sql stable security definer set search_path = public as $$
  select email from public.perfis where usuario = lower(trim(p_usuario)) limit 1;
$$;

create or replace function public.usuario_disponivel(p_usuario text)
returns boolean language sql stable security definer set search_path = public as $$
  select lower(trim(p_usuario)) ~ '^[a-z0-9._-]{3,30}$'
     and not exists (select 1 from public.perfis where usuario = lower(trim(p_usuario)));
$$;

-- Lista para o painel "Usuários" (só admin)
create or replace function public.listar_usuarios()
returns table (id uuid, usuario text, nome text, email text, status text, papel text,
               criado_em timestamptz, aprovado_em timestamptz, ultimo_acesso timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Apenas administradores.'; end if;
  return query
    select p.id, p.usuario, p.nome, p.email, p.status,
           case when p.papel = 'admin' or exists (select 1 from public.admins a where a.user_id = p.id) then 'admin' else 'leitor' end,
           p.criado_em, p.aprovado_em, u.last_sign_in_at
    from public.perfis p join auth.users u on u.id = p.id
    order by p.criado_em desc;
end $$;

-- Aprovar / recusar / bloquear / tornar admin (só admin)
create or replace function public.admin_atualizar_usuario(p_id uuid, p_status text default null, p_papel text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Apenas administradores.'; end if;
  if p_id = auth.uid() then raise exception 'Você não pode alterar o seu próprio acesso.'; end if;
  if p_status is not null and p_status not in ('pendente','aprovado','rejeitado','bloqueado') then raise exception 'Status inválido.'; end if;
  if p_papel  is not null and p_papel  not in ('leitor','admin') then raise exception 'Papel inválido.'; end if;

  update public.perfis set
    status        = coalesce(p_status, status),
    papel         = coalesce(p_papel, papel),
    aprovado_por  = case when p_status = 'aprovado' then auth.uid() else aprovado_por end,
    aprovado_em   = case when p_status = 'aprovado' then now() else aprovado_em end,
    atualizado_em = now()
  where id = p_id;
  if not found then raise exception 'Usuário não encontrado.'; end if;

  if p_papel = 'leitor' then delete from public.admins where user_id = p_id; end if;
  -- A aprovação do admin também confirma o e-mail (dispensa o link de confirmação)
  if p_status = 'aprovado' then
    update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = p_id;
  end if;
end $$;

-- Redefinir senha de alguém (só admin) — útil quando a pessoa não recebe e-mail
create or replace function public.admin_redefinir_senha(p_id uuid, p_senha text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'Apenas administradores.'; end if;
  if p_id = auth.uid() then raise exception 'Para a sua própria senha, use "Trocar senha".'; end if;
  if length(coalesce(p_senha, '')) < 8 or p_senha !~ '[A-Za-z]' or p_senha !~ '[0-9]' then
    raise exception 'Senha fraca: mínimo de 8 caracteres, com letras e números.';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf')), updated_at = now() where id = p_id;
  if not found then raise exception 'Usuário não encontrado.'; end if;
end $$;

-- 6) Permissões ------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.admins enable row level security;
revoke all on public.perfis, public.admins from anon;
grant select on public.perfis, public.admins to authenticated;

drop policy if exists "perfil_proprio_ou_admin" on public.perfis;
create policy "perfil_proprio_ou_admin" on public.perfis for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "ver_proprio" on public.admins;
create policy "ver_proprio" on public.admins for select to authenticated using (user_id = auth.uid());
-- Ninguém altera perfis direto: só pelo gatilho de cadastro e pelas funções de admin.

revoke all on function public._usuario_livre(text, uuid), public._novo_usuario() from public, anon, authenticated;
revoke all on function public.is_aprovado(), public.is_admin(), public.email_do_usuario(text), public.usuario_disponivel(text),
  public.listar_usuarios(), public.admin_atualizar_usuario(uuid, text, text), public.admin_redefinir_senha(uuid, text) from public;
grant execute on function public.email_do_usuario(text), public.usuario_disponivel(text) to anon, authenticated;
grant execute on function public.is_aprovado(), public.is_admin(), public.listar_usuarios(),
  public.admin_atualizar_usuario(uuid, text, text), public.admin_redefinir_senha(uuid, text) to authenticated;

-- =====================================================================
-- 7) PRIMEIRO ADMINISTRADOR
--    Se você já tinha usuários, eles foram migrados como aprovados (os que
--    estavam na tabela admins viraram administradores). Num projeto novo,
--    crie a sua conta pela tela ("Criar usuário") e depois rode, trocando o e-mail:
--
-- update public.perfis set status = 'aprovado', papel = 'admin', aprovado_em = now()
--  where email = 'nome.sobrenome@global.ntt';
-- update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now())
--  where email = 'nome.sobrenome@global.ntt';
-- =====================================================================

notify pgrst, 'reload schema';

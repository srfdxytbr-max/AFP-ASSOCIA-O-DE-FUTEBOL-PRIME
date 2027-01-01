create table coaches(user_id uuid primary key references auth.users on delete cascade, email text not null, club_id bigint not null references clubs on delete cascade);
create table announcements(id bigint generated always as identity primary key, club_id bigint not null references clubs on delete cascade, body text not null check(length(body) between 1 and 1000), created_at timestamptz not null default now());
create function my_club() returns bigint language sql stable security definer set search_path=public as
$$select club_id from coaches where user_id=auth.uid()$$;
alter table coaches enable row level security;
alter table announcements enable row level security;
create policy ver on coaches for select to authenticated using(is_admin() or user_id=auth.uid());
create policy tirar on coaches for delete to authenticated using(is_admin());
create policy ler on announcements for select using(true);
create policy gerir on announcements for all to authenticated using(is_admin() or club_id=my_club()) with check(is_admin() or club_id=my_club());
create policy tecnico on players for all to authenticated using(club_id=my_club()) with check(club_id=my_club());
create policy foto_tecnico on storage.objects for insert to authenticated with check(bucket_id='escudos' and name like 'jogadores/'||my_club()||'/%');
create function set_coach(p_email text,p_club bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_admin() then raise exception 'sem permissão'; end if;
 insert into coaches select id,email,p_club from auth.users where lower(email)=lower(p_email) and email_confirmed_at is not null
  on conflict(user_id) do update set club_id=excluded.club_id;
 if not found then raise exception 'Conta não encontrada ou e-mail ainda não confirmado'; end if;
end $$;
notify pgrst, 'reload schema';

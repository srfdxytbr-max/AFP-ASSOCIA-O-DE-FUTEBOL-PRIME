create table admins(user_id uuid primary key references auth.users on delete cascade, email text not null);
create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from admins where user_id=auth.uid())$$;
create table clubs(id bigint generated always as identity primary key, name text not null unique, acronym text not null, president text, info text, crest_url text);
create table competitions(id bigint generated always as identity primary key, name text not null, season text not null, champion_id bigint references clubs, unique(name,season));
create table entries(id bigint generated always as identity primary key, competition_id bigint not null references competitions on delete cascade, club_id bigint not null references clubs, unique(competition_id,club_id));
create table matches(id bigint generated always as identity primary key, competition_id bigint not null, round int not null check(round>0), home_id bigint not null, away_id bigint not null, kickoff timestamptz, home_goals int check(home_goals>=0), away_goals int check(away_goals>=0),
 status text not null default 'agendada' check(status in('agendada','em andamento','finalizada')),
 check(home_id<>away_id), check(status<>'finalizada' or (home_goals is not null and away_goals is not null)),
 foreign key(competition_id,home_id) references entries(competition_id,club_id), foreign key(competition_id,away_id) references entries(competition_id,club_id));
create table zones(id bigint generated always as identity primary key, competition_id bigint not null references competitions on delete cascade, from_pos int not null, to_pos int not null check(to_pos>=from_pos), color text not null check(color in('verde','amarelo','vermelho')), label text not null);

do $$ declare t text; begin
 foreach t in array array['clubs','competitions','entries','matches','zones'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy ler on %I for select using(true)',t);
  execute format('create policy gerir on %I for all to authenticated using(is_admin()) with check(is_admin())',t);
 end loop; end $$;
alter table admins enable row level security;
create policy ler on admins for select to authenticated using(is_admin());
create policy remover on admins for delete to authenticated using(is_admin() and user_id<>auth.uid());
create function add_admin(p_email text) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_admin() then raise exception 'sem permissão'; end if;
 insert into admins select id,email from auth.users where email=p_email on conflict do nothing;
 if not found then raise exception 'conta inexistente ou já é admin'; end if;
end $$;

insert into storage.buckets(id,name,public) values('escudos','escudos',true);
create policy escudos_admin on storage.objects for all to authenticated using(bucket_id='escudos' and is_admin()) with check(bucket_id='escudos' and is_admin());

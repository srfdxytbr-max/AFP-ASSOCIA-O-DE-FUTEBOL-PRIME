-- Troque SEU_EMAIL pelo e-mail da sua conta no site
create table owner(unico boolean primary key default true check(unico), user_id uuid not null references auth.users);
alter table owner enable row level security;
insert into owner(user_id) select id from auth.users where lower(email)=lower('SEU_EMAIL');
create function is_owner() returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from owner where user_id=auth.uid())$$;
create table highlights(id bigint generated always as identity primary key, player_id bigint not null unique references players on delete cascade, label text not null check(length(label) between 1 and 40));
alter table highlights enable row level security;
create policy ler on highlights for select using(true);
create policy dono on highlights for all to authenticated using(is_owner()) with check(is_owner());
notify pgrst, 'reload schema';
select case when count(*)=1 then 'Dono definido' else 'E-MAIL NÃO ENCONTRADO' end from owner;

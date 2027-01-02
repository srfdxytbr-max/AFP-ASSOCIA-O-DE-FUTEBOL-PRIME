-- Rode depois do destaques.sql
create table roles(id bigint generated always as identity primary key, name text not null unique check(length(name) between 1 and 40), color text not null default '#2b7bff' check(color ~ '^#[0-9a-fA-F]{6}$'));
alter table roles enable row level security;
create policy ler on roles for select using(true);
create policy dono on roles for all to authenticated using(is_owner()) with check(is_owner());
alter table highlights add column role_id bigint references roles on delete cascade;
insert into roles(name) select distinct label from highlights;
update highlights h set role_id=r.id from roles r where r.name=h.label;
alter table highlights drop column label, alter column role_id set not null;
notify pgrst, 'reload schema';

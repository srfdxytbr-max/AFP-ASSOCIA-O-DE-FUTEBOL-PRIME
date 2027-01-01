alter table goals add column assist_id bigint references players on delete set null;
alter table matches add column motm_id bigint references players on delete set null;
create table cards(id bigint generated always as identity primary key, match_id bigint not null references matches on delete cascade, player_id bigint not null references players on delete cascade, color text not null check(color in('amarelo','vermelho')), minute int check(minute>=0));
alter table cards enable row level security;
create policy ler on cards for select using(true);
create policy gerir on cards for all to authenticated using(is_admin()) with check(is_admin());
notify pgrst, 'reload schema';

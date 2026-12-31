create table players(id bigint generated always as identity primary key, club_id bigint not null references clubs on delete cascade, name text not null, number int check(number>=0), position text, photo_url text);
create table goals(id bigint generated always as identity primary key, match_id bigint not null references matches on delete cascade, player_id bigint not null references players, own boolean not null default false, minute int check(minute>=0));
alter table players enable row level security;
alter table goals enable row level security;
create policy ler on players for select using(true);
create policy ler on goals for select using(true);
create policy gerir on players for all to authenticated using(is_admin()) with check(is_admin());
create policy gerir on goals for all to authenticated using(is_admin()) with check(is_admin());
notify pgrst, 'reload schema';

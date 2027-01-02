create table player_titles(id bigint generated always as identity primary key, player_id bigint not null references players on delete cascade, competition_id bigint not null references competitions on delete cascade, unique(player_id,competition_id));
alter table player_titles enable row level security;
create policy ler on player_titles for select using(true);
create function guardar_titulos() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='UPDATE' and new.champion_id is not distinct from old.champion_id then return new; end if;
 delete from player_titles where competition_id=new.id;
 insert into player_titles(player_id,competition_id) select id,new.id from players where club_id=new.champion_id;
 return new;
end $$;
create trigger guardar_titulos after insert or update of champion_id on competitions for each row execute function guardar_titulos();
insert into player_titles(player_id,competition_id) select p.id,c.id from competitions c join players p on p.club_id=c.champion_id;
notify pgrst, 'reload schema';

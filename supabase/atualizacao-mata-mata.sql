alter table matches add column slot int, add column pen_home int check(pen_home>=0), add column pen_away int check(pen_away>=0), add unique(competition_id,round,slot);

create function avancar() returns trigger language plpgsql as $$
declare o matches; w bigint; ow bigint; h bigint; a bigint; total int;
begin
 if new.slot is null or new.status<>'finalizada' then return new; end if;
 if new.home_goals=new.away_goals and (new.pen_home is null or new.pen_away is null or new.pen_home=new.pen_away) then
  raise exception 'Empate no mata-mata: informe os pênaltis com um vencedor'; end if;
 w := case when (new.home_goals,coalesce(new.pen_home,0))>(new.away_goals,coalesce(new.pen_away,0)) then new.home_id else new.away_id end;
 select count(*) into total from matches where competition_id=new.competition_id and round=1;
 if total >> (new.round-1) = 1 then update competitions set champion_id=w where id=new.competition_id; return new; end if;
 select * into o from matches where competition_id=new.competition_id and round=new.round and slot=(new.slot # 1);
 if o.status is distinct from 'finalizada' then return new; end if;
 ow := case when (o.home_goals,coalesce(o.pen_home,0))>(o.away_goals,coalesce(o.pen_away,0)) then o.home_id else o.away_id end;
 h := case when new.slot%2=0 then w else ow end; a := case when new.slot%2=0 then ow else w end;
 if exists(select 1 from matches where competition_id=new.competition_id and round=new.round+1 and slot=new.slot/2 and status='finalizada' and (home_id,away_id)<>(h,a)) then
  raise exception 'A fase seguinte já terminou. Exclua essa partida antes de corrigir'; end if;
 insert into matches(competition_id,round,slot,home_id,away_id) values(new.competition_id,new.round+1,new.slot/2,h,a)
  on conflict(competition_id,round,slot) do update set home_id=excluded.home_id, away_id=excluded.away_id;
 return new;
end $$;
create trigger avancar after insert or update on matches for each row execute function avancar();

create function criar_mata_mata(p_name text,p_season text,p_clubs bigint[]) returns void language plpgsql as $$
declare c bigint; n int := cardinality(p_clubs);
begin
 if n not in(2,4,8,16,32) then raise exception 'Escolha 2, 4, 8, 16 ou 32 clubes'; end if;
 insert into competitions(name,season) values(p_name,p_season) returning id into c;
 insert into entries(competition_id,club_id) select c,unnest(p_clubs);
 for i in 0..n/2-1 loop
  insert into matches(competition_id,round,slot,home_id,away_id) values(c,1,i,p_clubs[2*i+1],p_clubs[2*i+2]);
 end loop;
end $$;

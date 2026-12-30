-- Troque SEU_PROJETO pelo código que aparece na URL do seu Supabase
create extension if not exists pg_net;
create table discord_msg(id int primary key, message_id text not null);
alter table discord_msg enable row level security;
create function avisar_discord() returns trigger language plpgsql security definer set search_path=public as $$
begin
 perform net.http_post(url:='https://SEU_PROJETO.supabase.co/functions/v1/tabela-discord', body:='{}'::jsonb);
 return null;
end $$;
create trigger discord_partidas after insert or update or delete on matches for each statement execute function avisar_discord();
create trigger discord_participantes after insert or delete on entries for each statement execute function avisar_discord();

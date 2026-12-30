# AFP — Associação de Futebol Prime
1. Crie um projeto em supabase.com e rode `supabase/schema.sql` no SQL Editor.
2. Em Authentication > Users, crie sua conta. Depois rode no SQL Editor:
   `insert into admins select id,email from auth.users where email='SEU_EMAIL';`
3. Publique na Vercel (importe o repositório) e defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings > API). Nunca use a chave service_role.
4. No painel: clubes, campeonatos (nomes "Série A" e "Série B"), participantes, zonas e partidas.

Local: `npm install`, copie `.env.example` para `.env`, `npm run dev`. Testes: `npm test`.
Pendente: Copa do Brasil (chaveamento).

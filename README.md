# Site eldorofinance.com (estático, Vercel)
Páginas: `/` (landing), `/privacidade`, `/termos`, `/excluir-conta`.
Os textos legais são rascunhos com `[COLCHETES]`: preencha e revise antes de publicar.
Deploy: no Vercel (projeto `eldoro-site`, ligado a `eldoro-group/eldoro-site`). Cada push na `main` publica em produção; outras branches geram prévia. Sem build: o Vercel serve os arquivos como estão.

## Landing (index.html)
- Página única, HTML/CSS/JS puros, sem build. Scripts em `js/` (nada de script embutido: a política de conteúdo do `vercel.json` bloqueia). A versão anterior está em `index-antiga.html` (pode apagar depois).
- Cores, fontes (Plus Jakarta Sans + Inter, em `fonts/`), ícones (Lucide, traço 1,5) e screenshots (`img/`, de `eldoro_app/screenshots_loja`) vêm do app.
- O cartão "Churrasco de sábado" do topo é fixo (R$ 480,00 para 4 pessoas, te devem R$ 360,00): sem campos nem botões ativos.
- Screenshots novos: gere `img/<nome>-440.webp` e `img/<nome>-880.webp` (largura 440 e 880).

### Lista de espera
O formulário grava direto no Supabase do Eldoro (URL e publishable key são públicas, as mesmas do app).
A tabela já foi criada no projeto Eldoro (migração `lista_espera`, 30/11/2026). SQL de referência:

```sql
create table if not exists public.lista_espera (
  id bigint generated always as identity primary key,
  email text not null check (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  origem text check (origem in ('hero', 'final')),
  criado_em timestamptz not null default now(),
  constraint lista_espera_email_unico unique (email)
);
alter table public.lista_espera enable row level security;
-- só INSERT: ninguém de fora consegue ler a lista
create policy "site insere na lista de espera" on public.lista_espera
  for insert to anon with check (true);
revoke all on public.lista_espera from anon, authenticated;
grant insert (email, origem) on public.lista_espera to anon;
```

Proteções: o formulário tem um campo escondido que só robô preenche, e o banco aceita no máximo 20 inscrições por minuto (migração `V5__lista_espera_limite` da API).

Ver os inscritos: `select email, origem, criado_em from lista_espera order by criado_em desc;`
Sem a tabela (ou se a gravação falhar), o site abre o app de e-mail da pessoa com uma mensagem pronta para eldorofinance@gmail.com.
Se preferir versionar no Flyway da API, o mesmo SQL serve como `V4__lista_espera.sql`.

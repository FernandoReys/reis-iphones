# Reis iPhones

Loja virtual de iPhones novos e seminovos. O cliente escolhe o aparelho, **reserva pelo site** e **paga presencialmente** (Pix, cartão ou dinheiro) na retirada ou na entrega. Ao concluir, ele envia o resumo da reserva para o WhatsApp da loja com um toque. A integração com o Mercado Pago está pronta no código, mas **desligada**.

**Tecnologias:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage, RLS) · Lucide · Framer Motion · React Hook Form · Zod · Vitest.

---

## O que já funciona

| Área | Recursos |
| --- | --- |
| Loja | Página inicial (banner, ofertas, destaques/mais vendidos, lançamentos, categorias, benefícios, avaliações, newsletter), busca, catálogo com filtros (modelo, preço, armazenamento, cor, condição, disponibilidade, ofertas) e ordenação, página de produto com variações que atualizam preço e estoque, avaliações de quem comprou |
| Carrinho | Salvo no navegador e na conta do cliente, quantidades, cupom, cálculo de entrega por CEP (ViaCEP + tabela própria), totais |
| Checkout | Login obrigatório, dados do cliente, retirada ou entrega, endereços salvos, forma de pagamento presencial, resumo, reserva criada no banco com preços e estoque **recalculados no servidor**, página de confirmação com botão do WhatsApp |
| Conta | Cadastro, login, recuperação de senha, dados pessoais (CPF validado), endereços, histórico e detalhes dos pedidos com linha do tempo de status, sair |
| Painel `/admin` | Dashboard (faturamento, vendas, reservas pendentes, produtos, estoque baixo, mais vendidos), produtos com variações, preços, promoções, estoque e imagens, categorias, cupons, pedidos (registrar pagamento presencial, avançar status, cancelar devolvendo estoque), clientes |
| SEO | Metadados por página e produto, Open Graph, JSON-LD (Store e Product), `sitemap.xml`, `robots.txt`, URLs amigáveis, imagens otimizadas |
| Segurança | RLS em todas as tabelas, pedidos criados só pelo servidor, admin verificado no servidor e no banco, cabeçalhos de segurança, validação Zod em todas as ações, redirecionamentos seguros, webhook com assinatura |

> Sem o Supabase configurado, o site roda em **modo demonstração**: mostra o catálogo de exemplo e desativa login, checkout e painel, com um aviso no topo.

---

## 1. Rodar no seu computador (VS Code)

Pré-requisitos: [Node.js 20.9+](https://nodejs.org) e [Git](https://git-scm.com).

```bash
# no terminal do VS Code, dentro da pasta do projeto
npm install
cp .env.example .env.local     # no Windows (PowerShell): copy .env.example .env.local
npm run dev
```

Abra http://localhost:3000. Sem preencher o `.env.local` você verá o modo demonstração.

Comandos úteis:

```bash
npm run dev          # servidor de desenvolvimento
npm run build        # build de produção (o mesmo que a Vercel executa)
npm run start        # roda o build de produção
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm test             # testes unitários (Vitest)
npm run seed:generate  # regenera supabase/seed.sql a partir de supabase/seed/catalog.source.json
```

---

## 2. Configurar o Supabase

1. Crie um projeto em https://supabase.com (região São Paulo, `sa-east-1`, de preferência).
2. Em **SQL Editor**, rode **na ordem** os arquivos de `supabase/migrations/`:
   1. `20261207000100_schema.sql` (tabelas, índices, constraints)
   2. `20261207000200_functions.sql` (criação de pedido, cupons, dashboard, pagamentos)
   3. `20261207000300_rls.sql` (Row Level Security e bucket de imagens)

   Ou, com a [Supabase CLI](https://supabase.com/docs/guides/cli): `npx supabase link --project-ref SEU_REF` e `npx supabase db push`.
3. (Opcional) Rode `supabase/seed.sql` para carregar o **catálogo de exemplo**. Os preços, estoques e garantias são ilustrativos: revise tudo no painel antes de abrir a loja (ou não rode o seed e cadastre seus produtos do zero).
4. Em **Project Settings > API**, copie para o `.env.local`:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - chave `anon` / `publishable` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - chave `service_role` / `secret` → `SUPABASE_SERVICE_ROLE_KEY` (**nunca** exponha esta chave)
5. Em **Authentication > URL Configuration**:
   - **Site URL**: `http://localhost:3000` (e depois o domínio da Vercel)
   - **Redirect URLs**: adicione `http://localhost:3000/auth/confirm` e `https://SEU-DOMINIO/auth/confirm`
6. (Recomendado) Em **Authentication > Emails**, traduza os modelos de e-mail para português.
7. **Crie seu usuário administrador:** cadastre-se no site normalmente e depois rode no SQL Editor:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'SEU-EMAIL@exemplo.com';
   ```

   Pronto: o link **Painel da loja** aparece em *Minha conta* e `/admin` passa a abrir.

### Como os dados ficam protegidos

- Clientes só leem os **próprios** pedidos, pagamentos, endereços e carrinho (RLS).
- Ninguém altera preço, estoque ou pedido pelo navegador: não existem permissões de escrita para clientes nessas tabelas.
- O pedido é criado pela função `create_order`, executável **somente** com a `service_role` (servidor). Ela trava as variações, confere estoque, recalcula preço e cupom e baixa o estoque em uma única transação.
- Ações do painel exigem papel `admin`, verificado no servidor e de novo no banco (`is_admin()`).
- Cancelar um pedido devolve estoque e uso do cupom automaticamente.
- Dados de cartão nunca são armazenados.

Para rodar os testes de banco (RLS e regras) em um Postgres local descartável:
`DATABASE_URL=postgres://postgres@localhost:5432/postgres ./scripts/test-db.sh`

---

## 3. Dados da loja

Preencha no `.env.local` (e na Vercel) o WhatsApp (`5511999999999`, só números), e-mail, endereço, horário e CNPJ. O WhatsApp é usado no botão de envio da reserva, no menu e no contato.

**Entrega:** `SHIPPING_RATES_BY_STATE` define os estados atendidos e o valor (ex.: `SP:2990,RJ:4990`). Fora da lista, só retirada. Como o pagamento é presencial, a entrega é paga no recebimento.

**Textos institucionais:** revise `src/content/pages.ts` (sobre, como comprar, garantia, trocas, privacidade, termos).

---

## 4. Mercado Pago (preparado, desligado)

O fluxo está implementado e testado, mas desativado porque a loja recebe só presencialmente. Para ativar no futuro:

1. Crie uma aplicação em https://www.mercadopago.com.br/developers (Checkout Pro).
2. Configure as variáveis:
   ```
   MERCADOPAGO_ENABLED=true
   NEXT_PUBLIC_ONLINE_PAYMENTS_ENABLED=true
   MERCADOPAGO_ACCESS_TOKEN=APP_USR-...
   MERCADOPAGO_WEBHOOK_SECRET=...   # "Assinatura secreta" da tela de Webhooks
   ```
3. Em **Webhooks**, cadastre `https://SEU-DOMINIO/api/webhooks/mercadopago` com o evento **Pagamentos**.

Como funciona: o checkout cria a reserva e uma preferência (Pix e cartão, conforme habilitado na sua conta). O pedido **só** muda para pago quando o webhook chega com assinatura válida, o servidor consulta o pagamento na API do Mercado Pago e o valor confere com o total do pedido. O retorno do navegador nunca aprova nada. Arquivos: `src/features/payments/mercadopago.ts` e `src/app/api/webhooks/mercadopago/route.ts`.

---

## 5. Publicar no GitHub

```bash
git init            # se ainda não for um repositório
git add .
git commit -m "Loja Reis iPhones"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/reis-iphones.git
git push -u origin main
```

O `.gitignore` já impede o envio de `.env.local`, `node_modules` e `.next`.

## 6. Publicar na Vercel

1. Em https://vercel.com, **Add New > Project** e importe o repositório.
2. Framework: Next.js (detectado). Não mude os comandos.
3. Em **Environment Variables**, cadastre as mesmas variáveis do `.env.local`, com `NEXT_PUBLIC_SITE_URL=https://SEU-DOMINIO`.
4. **Deploy.**
5. Volte ao Supabase e adicione o domínio da Vercel em **Site URL** e `https://SEU-DOMINIO/auth/confirm` em **Redirect URLs**.
6. (Opcional) Conecte seu domínio próprio em **Settings > Domains** e atualize `NEXT_PUBLIC_SITE_URL`.

---

## Estrutura

```
src/
  app/            rotas: (store) loja e conta, admin/ painel, api/ webhooks, auth/ confirmação
  components/     componentes reutilizáveis (ui, layout, product, cart, checkout, account, admin)
  features/       regras de negócio por domínio (catalog, cart, checkout, account, admin, payments)
  lib/            Supabase (clientes servidor/navegador/serviço), autenticação, rótulos
  hooks/          useCart, useCartView, useSession
  types/          tipos de catálogo, pedidos e ações
  utils/          formatação, cores, redirecionamento seguro
  config/         dados da loja e frete
  content/        catálogo de demonstração e páginas institucionais
supabase/
  migrations/     SQL versionado
  seed.sql        catálogo de exemplo (gerado)
  tests/          testes de RLS e regras de pedido
tests/            testes unitários
```

## Antes de abrir a loja

- [ ] Revisar ou substituir produtos, preços, estoques e garantias de exemplo
- [ ] Enviar fotos reais dos aparelhos no painel (sem fotos, a loja mostra uma ilustração na cor da variação)
- [ ] Preencher WhatsApp, endereço, horário, e-mail e CNPJ
- [ ] Revisar textos de garantia, trocas, privacidade e termos
- [ ] Traduzir os e-mails do Supabase Auth
- [ ] Criar o usuário administrador

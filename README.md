# Fechamento de Obras · CENEGED

Painel do **Controle Fechamento de Obras** (aba BASE), lendo a planilha do Google **ao vivo**.
Não usa banco de dados: quem edita a planilha faz o painel mudar para todo mundo em até 1 minuto, sem recarregar a página.
No topo aparece **"Ao vivo · lido às HH:MM:SS"** e **"Última alteração na planilha: hoje às HH:MM por Fulano"**.

## Como funciona

```
Planilha Google  ──►  /api/dados (função da Vercel)  ──►  painel no navegador
                       lê a aba BASE                       busca de novo a cada 1 min
```

- `public/` – o painel (HTML, gráficos, filtros, modo claro/escuro).
- `api/dados.js` – lê a planilha no servidor da Vercel e entrega ao painel. Guarda a resposta por 15 segundos,
  para que muita gente abrindo ao mesmo tempo não sobrecarregue o Google.

---

## 1. Subir no GitHub

1. Entre em <https://github.com/new>, dê o nome `fechamento-de-obras`, marque **Private** e clique em **Create repository**.
2. Na página do repositório vazio, clique em **uploading an existing file**.
3. Descompacte o `.zip` no computador e **arraste o conteúdo da pasta** (`api`, `public`, `package.json`, `vercel.json`, `README.md`, `.gitignore`) para a página.
4. Clique em **Commit changes**.

## 2. Publicar na Vercel

1. Entre em <https://vercel.com/new> com a sua conta do GitHub.
2. Em **Import Git Repository**, escolha `fechamento-de-obras` → **Import**.
3. Em **Framework Preset**, deixe **Other**. Não mude mais nada.
4. Clique em **Deploy**. Em ~1 minuto sai o endereço, algo como `fechamento-de-obras.vercel.app`.

Toda vez que você mudar um arquivo no GitHub, a Vercel publica de novo sozinha.

## 3. Dar acesso à planilha (escolha UM jeito)

### Jeito A – mais simples (planilha aberta por link)

1. Na planilha: **Compartilhar → Acesso geral → Qualquer pessoa com o link → Leitor**.
2. Pronto. O painel já lê.

Para mostrar **"Última alteração na planilha"** nesse jeito (opcional):
1. Em <https://console.cloud.google.com/apis/library/drive.googleapis.com> ative a **Google Drive API**.
2. Em **APIs e serviços → Credenciais → Criar credenciais → Chave de API**, copie a chave.
3. Na Vercel: **Settings → Environment Variables** → `GOOGLE_API_KEY` = a chave → **Save** → **Deployments → ⋯ → Redeploy**.

> Sem a chave, o painel mostra só "lido às HH:MM:SS".

### Jeito B – planilha continua privada (recomendado para dados da empresa)

1. Em <https://console.cloud.google.com> crie um projeto (ex.: `painel-obras`).
2. Ative **Google Sheets API** e **Google Drive API** (menu **APIs e serviços → Biblioteca**).
3. **IAM e administrador → Contas de serviço → Criar conta de serviço** (nome: `painel-obras`). Não precisa dar papel.
4. Abra a conta criada → **Chaves → Adicionar chave → JSON**. Baixa um arquivo `.json`.
5. Copie o e-mail da conta (termina em `@...iam.gserviceaccount.com`) e **compartilhe a planilha com ele como Leitor**.
6. Na Vercel: **Settings → Environment Variables** → nome `GOOGLE_SERVICE_ACCOUNT_JSON`, valor = **todo o conteúdo do arquivo .json** → **Save**.
7. **Deployments → ⋯ → Redeploy**.

Nesse jeito a "Última alteração na planilha" aparece com o nome de quem editou, sem precisar de mais nada.

> ⚠ Nunca coloque o arquivo `.json` da chave no GitHub. Ele vai só na variável da Vercel.

## Outras variáveis (opcionais)

| Variável | Padrão | Para quê |
|---|---|---|
| `SHEET_ID` | ID da planilha atual | trocar de planilha |
| `SHEET_ABA` | `BASE` | nome da aba (jeito B) |
| `SHEET_GID` | `0` | número da aba, o `gid=` do link (jeito A) |

## Quem consegue ver o painel

O endereço `.vercel.app` abre para qualquer pessoa que tiver o link (o site não aparece no Google).
Para exigir login, use **Settings → Deployment Protection** na Vercel.

## Testar no computador (opcional)

```
npm i -g vercel
vercel dev
```
e abra <http://localhost:3000>.

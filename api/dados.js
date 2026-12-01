// Função da Vercel: lê a aba BASE da planilha e devolve para o painel.
//
// Dois jeitos de ler (configure nas variáveis de ambiente da Vercel):
//  1) Planilha privada (recomendado): GOOGLE_SERVICE_ACCOUNT_JSON com a chave de uma conta de serviço do Google
//     que tenha acesso de leitor à planilha. Também traz a hora e o autor da última alteração.
//  2) Planilha com "Qualquer pessoa com o link: Leitor": não precisa de chave nenhuma.
//     Para mostrar a hora da última alteração nesse modo, defina GOOGLE_API_KEY (opcional).
//
// Outras variáveis (opcionais): SHEET_ID, SHEET_ABA (padrão BASE), SHEET_GID (padrão 0).

const crypto = require('crypto');

const SHEET_ID = process.env.SHEET_ID || '1_9JevqDYO5cd7RfW8GXgk4XEu8rHNJjeoQHH5hayhfg';
const ABA = process.env.SHEET_ABA || 'BASE';
const GID = process.env.SHEET_GID || '0';

let tokenCache = null;

function contaDeServico() {
  const bruto = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!bruto) return null;
  let sa;
  try { sa = JSON.parse(bruto); } catch (e) {
    try { sa = JSON.parse(Buffer.from(bruto, 'base64').toString('utf8')); } catch (e2) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON não é um JSON válido');
    }
  }
  if (sa.private_key) sa.private_key = sa.private_key.replace(/\\n/g, '\n');
  return sa;
}

async function token(sa) {
  const agora = Math.floor(Date.now() / 1000);
  if (tokenCache && tokenCache.expira > agora + 60) return tokenCache.valor;
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const semAssinatura = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/drive.metadata.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: agora,
    exp: agora + 3600,
  })}`;
  const assinatura = crypto.createSign('RSA-SHA256').update(semAssinatura).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${semAssinatura}.${assinatura}` }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Login da conta de serviço falhou: ${j.error_description || j.error || r.status}`);
  tokenCache = { valor: j.access_token, expira: agora + (j.expires_in || 3600) };
  return j.access_token;
}

async function ultimaAlteracao(auth) {
  const campos = 'modifiedTime,lastModifyingUser(displayName)';
  const url = `https://www.googleapis.com/drive/v3/files/${SHEET_ID}?fields=${encodeURIComponent(campos)}&supportsAllDrives=true`
    + (auth.chave ? `&key=${auth.chave}` : '');
  try {
    const r = await fetch(url, auth.token ? { headers: { Authorization: `Bearer ${auth.token}` } } : {});
    if (!r.ok) return {};
    const j = await r.json();
    return { editadoEm: j.modifiedTime || null, editadoPor: (j.lastModifyingUser && j.lastModifyingUser.displayName) || null };
  } catch (e) {
    return {};
  }
}

module.exports = async (req, res) => {
  try {
    const sa = contaDeServico();
    let corpo;
    if (sa) {
      const t = await token(sa);
      const [valores, meta] = await Promise.all([
        fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(ABA)}?valueRenderOption=FORMATTED_VALUE`, {
          headers: { Authorization: `Bearer ${t}` },
        }).then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(`A planilha recusou a leitura (${(j.error && j.error.message) || r.status}). Compartilhe a planilha com ${sa.client_email} como Leitor.`);
          return j;
        }),
        ultimaAlteracao({ token: t }),
      ]);
      corpo = { values: valores.values || [], ...meta };
    } else {
      const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${GID}`;
      const [csv, meta] = await Promise.all([
        fetch(url, { redirect: 'follow' }).then(async (r) => {
          const tipo = r.headers.get('content-type') || '';
          const texto = await r.text();
          if (!r.ok || tipo.includes('text/html')) {
            throw new Error('A planilha não está aberta para leitura. Compartilhe como "Qualquer pessoa com o link: Leitor" ou configure GOOGLE_SERVICE_ACCOUNT_JSON.');
          }
          return texto;
        }),
        process.env.GOOGLE_API_KEY ? ultimaAlteracao({ chave: process.env.GOOGLE_API_KEY }) : Promise.resolve({}),
      ]);
      corpo = { text: csv, ...meta };
    }
    corpo.lidoEm = new Date().toISOString();
    // Guarda a resposta por 15 s no servidor da Vercel: muita gente abrindo ao mesmo tempo não sobrecarrega o Google.
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=45');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(corpo));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ erro: e.message });
  }
};

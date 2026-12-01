// ===== Leitura da aba BASE =====
dash.loader('base', {
  description: 'Transforma as células da aba BASE em linhas: a 1ª linha dá o nome das colunas, INICIO e TERMINO repetidos recebem o nome do processo (SATÉLITE, CADASTRO) e LINHA é o número da linha na planilha.',
  fn: ({ answer }) => {
    const csv = (t) => {
      const linhas = [];
      let linha = [], cel = '', aspas = false;
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (aspas) {
          if (c === '"') { if (t[i + 1] === '"') { cel += '"'; i++; } else aspas = false; } else cel += c;
        } else if (c === '"') aspas = true;
        else if (c === ',') { linha.push(cel); cel = ''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && t[i + 1] === '\n') i++;
          linha.push(cel); linhas.push(linha); linha = []; cel = '';
        } else cel += c;
      }
      if (cel !== '' || linha.length) { linha.push(cel); linhas.push(linha); }
      return linhas;
    };
    const acha = (a) => {
      if (typeof a === 'string') {
        try { return acha(JSON.parse(a)); } catch (e) { return a.includes(',') ? csv(a) : null; }
      }
      if (Array.isArray(a)) {
        if (a.length && a.every(Array.isArray)) return a;
        for (const x of a) { const v = acha(x); if (v) return v; }
        return null;
      }
      if (a && typeof a === 'object') {
        if (a.error) throw new Error(typeof a.error === 'string' ? a.error : a.error.message || 'O conector devolveu um erro.');
        if (Array.isArray(a.valueRanges) && a.valueRanges[0]) { const v = acha(a.valueRanges[0]); if (v) return v; }
        for (const k of ['values', 'data', 'rows', 'result', 'content', 'text']) {
          if (a[k] == null) continue;
          const v = acha(a[k]);
          if (v) return v;
        }
      }
      return null;
    };
    const valores = acha(answer);
    if (!valores || !valores.length) throw new Error('A resposta não trouxe as células da aba BASE.');

    const sem = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
    const letra = (i) => { let s = ''; let n = i + 1; while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
    let contexto = '';
    const usados = new Set(['LINHA']);
    const nomes = valores[0].map((h, i) => {
      const t = String(h ?? '').trim();
      const n = sem(t);
      if (n.startsWith('ANALISTA AS BUILT') || n.startsWith('ANALISTA ASBUILT')) contexto = 'AS BUILT';
      else if (n.startsWith('ANALISTA SATELITE')) contexto = 'SATÉLITE';
      else if (n.startsWith('ANALISTA CADASTRO')) contexto = 'CADASTRO';
      else if (n === 'LINHA VIVA' || n === 'VALOR TOTAL' || n === 'ENVIADA') contexto = '';
      let nome = t || `COLUNA ${letra(i)}`;
      if ((n === 'INICIO' || n === 'TERMINO') && contexto) nome = `${t} ${contexto}`;
      while (usados.has(nome)) nome += ' (2)';
      usados.add(nome);
      return nome;
    });
    const rows = valores.slice(1).map((r, k) => {
      const o = { LINHA: k + 2 };
      nomes.forEach((nome, i) => {
        const v = r && r[i];
        o[nome] = v === '' || v == null ? null : v;
      });
      return o;
    });
    return { columns: ['LINHA', ...nomes], rows };
  },
});

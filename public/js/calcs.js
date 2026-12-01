// ===== Cálculos do painel Fechamento de Obras =====
// Todos partem de "obras": as linhas da aba BASE já com datas e valores lidos.

dash.calc('obras', {
  inputs: ['base'],
  title: 'Obras da planilha (datas e valores lidos)',
  fn: (base) => {
    const sem = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, '');
    const txt = (v) => (v == null ? '' : String(v).trim());
    const cols = {};
    for (const r of base) for (const k of Object.keys(r)) if (!(sem(k) in cols)) cols[sem(k)] = k;
    const col = (row, nome) => (cols[nome] != null ? row[cols[nome]] : null);

    const agora = new Date();
    const f2 = (n) => String(n).padStart(2, '0');
    const hoje = `${agora.getFullYear()}-${f2(agora.getMonth() + 1)}-${f2(agora.getDate())}`;
    const anoHoje = agora.getFullYear();
    const existe = (y, m, d) => {
      const t = new Date(Date.UTC(y, m - 1, d));
      return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
    };

    // Lê uma data dd/mm/aaaa (aceita d/m, ponto no fim, ano com 2 dígitos ou sem ano).
    const data = (v, campo, problemas) => {
      if (v == null || v === '') return null;
      if (typeof v === 'number') {
        const t = new Date(Math.round((v - 25569) * 864e5));
        return t.toISOString().slice(0, 10);
      }
      const bruto = txt(v);
      if (!bruto || sem(bruto) === 'OK') return null;
      const s = bruto.replace(/[\s.,;]+$/, '').split(/\s+/)[0];
      let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2}|\d{4}))?$/);
      if (m) {
        const d = +m[1], mes = +m[2];
        let y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null;
        const semAno = y == null;
        if (semAno) {
          y = anoHoje;
          if (`${y}-${f2(mes)}-${f2(d)}` > hoje) y -= 1;
        }
        if (existe(y, mes, d)) {
          const r = `${y}-${f2(mes)}-${f2(d)}`;
          if (y < 2025) {
            problemas.push({ campo, valor: bruto, problema: `Ano ${y} — parece erro de digitação; fica fora das contagens por dia e mês` });
            return null;
          }
          if (semAno) problemas.push({ campo, valor: bruto, problema: `Sem ano — contei como ${f2(d)}/${f2(mes)}/${y}` });
          else if (r > hoje) problemas.push({ campo, valor: bruto, problema: 'Data no futuro — contei assim mesmo' });
          return r;
        }
      }
      m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m && existe(+m[1], +m[2], +m[3])) return s;
      problemas.push({ campo, valor: bruto, problema: 'Data ilegível — fica fora das contagens por dia e mês' });
      return null;
    };

    // "R$ 10.582,99", "4.658,46", "1284,13" ou número -> reais
    const valor = (v) => {
      if (v == null || v === '') return null;
      if (typeof v === 'number') return v;
      let s = String(v).replace(/R\$|\s| /g, '');
      if (!s || s === '-') return null;
      const neg = s.startsWith('-') || /^\(.*\)$/.test(s);
      s = s.replace(/[()\-]/g, '');
      if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
      else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
      const n = Number(s);
      return Number.isFinite(n) ? (neg ? -n : n) : null;
    };
    const nome = (v) => txt(v).toUpperCase().replace(/\s+/g, ' ');
    const temDigito = (v) => /\d/.test(txt(v));

    const out = [];
    base.forEach((r, i) => {
      const sap = txt(col(r, 'SAP'));
      const nota = txt(col(r, 'NOTA'));
      if (!sap && !nota) return;
      const problemas = [];
      const proc = (analista, ini, fim, status, rotulo) => {
        const fimTxt = col(r, fim);
        const st = status ? sem(col(r, status)) : '';
        const inicio = data(col(r, ini), `Início ${rotulo}`, problemas);
        const termino = data(fimTxt, `Término ${rotulo}`, problemas);
        if (inicio && termino && termino < inicio) {
          problemas.push({ campo: `Término ${rotulo}`, valor: txt(fimTxt), problema: `Antes do Início (${txt(col(r, ini))}) — confira` });
        }
        return {
          analista: nome(col(r, analista)),
          inicio,
          fim: termino,
          feito: st === 'OK' || sem(fimTxt) === 'OK' || temDigito(fimTxt),
        };
      };
      const ab = proc('ANALISTAASBUILT', 'INICIOASBUILT', 'ASBUILT', null, 'As Built');
      const sat = proc('ANALISTASATELITE', 'INICIOSATELITE', 'TERMINOSATELITE', 'SATELITE', 'Satélite');
      const cad = proc('ANALISTACADASTRO', 'INICIOCADASTRO', 'TERMINOCADASTRO', 'CADASTRO', 'Cadastro');
      const env = sem(col(r, 'ENVIADA'));
      out.push({
        linha: Number(col(r, 'LINHA')) || i + 2,
        sap, nota,
        tipo: txt(col(r, 'TIPODEPROJETO')).toUpperCase(),
        valor_total: valor(col(r, 'VALORTOTAL')),
        enviada: env === 'SIM' ? 'SIM' : env === 'NAO' ? 'NÃO' : '',
        data_envio: data(col(r, 'DATADOENVIO'), 'Data do envio', problemas),
        ab_analista: ab.analista, ab_inicio: ab.inicio, ab_fim: ab.fim, ab_feito: ab.feito,
        sat_analista: sat.analista, sat_inicio: sat.inicio, sat_fim: sat.fim, sat_feito: sat.feito,
        cad_analista: cad.analista, cad_inicio: cad.inicio, cad_fim: cad.fim, cad_feito: cad.feito,
        problemas,
      });
    });
    return out;
  },
});

// Período escolhido nos filtros: dia (se houver) ou mês e ano. Vazio = mês/ano atual; 'todos' = sem filtro.
const periodo = () => {
  const agora = new Date();
  const p = dash.params();
  const diaSel = /^\d{4}-\d{2}-\d{2}$/.test(p.dia || '') ? p.dia : null;
  const mes = p.mes === 'todos' ? 'todos' : /^(0[1-9]|1[0-2])$/.test(p.mes || '') ? p.mes : String(agora.getMonth() + 1).padStart(2, '0');
  const ano = p.ano === 'todos' ? 'todos' : /^\d{4}$/.test(p.ano || '') ? p.ano : String(agora.getFullYear());
  const noMes = (x) => !!x && (ano === 'todos' || x.slice(0, 4) === ano) && (mes === 'todos' || x.slice(5, 7) === mes);
  const bate = (x) => !!x && (diaSel ? x === diaSel : noMes(x));
  return { diaSel, mes, ano, noMes, bate, tudo: mes === 'todos' && ano === 'todos' };
};
const ORDEM = { 'As Built': 0, 'Satélite': 1, 'Cadastro': 2 };
const PROCESSOS = [['As Built', 'ab'], ['Satélite', 'sat'], ['Cadastro', 'cad']];

dash.calc('envios', {
  inputs: ['obras'],
  fn: (obras) => {
    const soma = (lista) => Math.round(lista.reduce((s, o) => s + (o.valor_total || 0), 0) * 100) / 100;
    const { diaSel, bate, tudo } = periodo();
    const env = obras.filter((o) => o.enviada === 'SIM');
    const nao = obras.filter((o) => o.enviada !== 'SIM');
    const filtradas = env.filter((o) => (!diaSel && tudo) || bate(o.data_envio));
    return [{
      enviadas: filtradas.length,
      valor_enviado: soma(filtradas),
      enviadas_total: env.length,
      valor_total_enviado: soma(env),
      enviadas_sem_valor: env.filter((o) => !o.valor_total).length,
      enviadas_sem_data: env.filter((o) => !o.data_envio).length,
      aguardando: nao.length,
      valor_aguardando: soma(nao),
      aguardando_sem_valor: nao.filter((o) => !o.valor_total).length,
    }];
  },
});

dash.calc('envios_mes', {
  inputs: ['obras'],
  fn: (obras) => {
    const { ano } = periodo();
    const meses = new Map();
    for (const o of obras) {
      if (o.enviada !== 'SIM' || !o.data_envio) continue;
      if (ano !== 'todos' && o.data_envio.slice(0, 4) !== ano) continue;
      const k = o.data_envio.slice(0, 7);
      const m = meses.get(k) || { mes: k, obras: 0, valor: 0 };
      m.obras += 1;
      m.valor += o.valor_total || 0;
      meses.set(k, m);
    }
    return [...meses.values()]
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .map((m) => ({ ...m, valor: Math.round(m.valor * 100) / 100 }));
  },
});

dash.calc('dia_obras', {
  inputs: ['obras'],
  fn: (obras) => {
    const { bate } = periodo();
    const out = [];
    for (const o of obras) {
      for (const [processo, k] of PROCESSOS) {
        const iniciou = bate(o[`${k}_inicio`]);
        const finalizou = bate(o[`${k}_fim`]);
        if (!iniciou && !finalizou) continue;
        out.push({
          id: `${o.linha}-${k}`,
          processo,
          analista: o[`${k}_analista`] || '(sem analista)',
          sap: o.sap,
          nota: o.nota,
          inicio: o[`${k}_inicio`],
          termino: o[`${k}_fim`],
          situacao: iniciou && finalizou ? 'Iniciou e finalizou' : finalizou ? 'Finalizou' : 'Iniciou',
          linha: o.linha,
        });
      }
    }
    return out.sort((a, b) => ORDEM[a.processo] - ORDEM[b.processo] || a.analista.localeCompare(b.analista) || a.situacao.localeCompare(b.situacao) || a.linha - b.linha);
  },
});

dash.calc('dia_resumo', {
  inputs: ['obras'],
  fn: (obras) => {
    const { bate } = periodo();
    const grupos = new Map();
    const grupo = (processo, analista) => {
      const chave = `${analista}|${processo}`;
      if (!grupos.has(chave)) grupos.set(chave, { chave, processo, analista, iniciadas: 0, finalizadas: 0 });
      return grupos.get(chave);
    };
    for (const o of obras) {
      for (const [processo, k] of PROCESSOS) {
        const a = o[`${k}_analista`];
        if (bate(o[`${k}_inicio`])) grupo(processo, a || '(sem analista)').iniciadas += 1;
        if (bate(o[`${k}_fim`])) grupo(processo, a || '(sem analista)').finalizadas += 1;
      }
    }
    return [...grupos.values()].sort((a, b) => ORDEM[a.processo] - ORDEM[b.processo] || a.analista.localeCompare(b.analista));
  },
});

dash.calc('dia_total', {
  inputs: ['dia_resumo'],
  fn: (dia_resumo) => [{
    iniciadas: dia_resumo.reduce((s, g) => s + g.iniciadas, 0),
    finalizadas: dia_resumo.reduce((s, g) => s + g.finalizadas, 0),
  }],
});

dash.calc('por_dia', {
  inputs: ['obras'],
  fn: (obras) => {
    const { noMes } = periodo();
    const grupos = new Map();
    const grupo = (dia, processo, analista) => {
      const chave = `${dia}|${analista}|${processo}`;
      if (!grupos.has(chave)) grupos.set(chave, { chave, dia, analista, processo, iniciadas: 0, finalizadas: 0 });
      return grupos.get(chave);
    };
    for (const o of obras) {
      for (const [processo, k] of PROCESSOS) {
        const a = o[`${k}_analista`] || '(sem analista)';
        const i = o[`${k}_inicio`], f = o[`${k}_fim`];
        if (noMes(i)) grupo(i, processo, a).iniciadas += 1;
        if (noMes(f)) grupo(f, processo, a).finalizadas += 1;
      }
    }
    return [...grupos.values()].sort((a, b) => b.dia.localeCompare(a.dia) || ORDEM[a.processo] - ORDEM[b.processo] || a.analista.localeCompare(b.analista));
  },
});

dash.calc('anos', {
  inputs: ['obras'],
  fn: (obras) => {
    const anos = new Set([new Date().getFullYear()]);
    const campos = ['ab_inicio', 'ab_fim', 'sat_inicio', 'sat_fim', 'cad_inicio', 'cad_fim', 'data_envio'];
    for (const o of obras) for (const c of campos) if (o[c]) anos.add(Number(o[c].slice(0, 4)));
    return [...anos].sort((a, b) => b - a).map((ano) => ({ ano }));
  },
});

dash.calc('alertas', {
  inputs: ['obras'],
  fn: (obras) => {
    const out = [];
    for (const o of obras) {
      o.problemas.forEach((p, i) => out.push({ id: `${o.linha}-${i}`, linha: o.linha, sap: o.sap, campo: p.campo, valor: p.valor, problema: p.problema }));
    }
    return out.sort((a, b) => a.linha - b.linha);
  },
});

dash.calc('alertas_n', {
  inputs: ['alertas'],
  fn: (alertas) => alertas.length,
});

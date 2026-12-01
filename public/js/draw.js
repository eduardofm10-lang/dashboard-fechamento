// ===== Desenhos do painel =====
window.FO = (() => {
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const inteiro = new Intl.NumberFormat('pt-BR');
  const f2 = (n) => String(n).padStart(2, '0');
  const isoLocal = (d) => `${d.getFullYear()}-${f2(d.getMonth() + 1)}-${f2(d.getDate())}`;
  const hoje = () => isoLocal(new Date());
  const dia = () => { const p = dash.params().dia; return /^\d{4}-\d{2}-\d{2}$/.test(p || '') ? p : hoje(); };
  // Filtros Mês e Ano: vazio = mês/ano atual; 'todos' = sem filtro.
  const nomesMes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mes = () => { const p = dash.params().mes; return p === 'todos' ? 'todos' : /^(0[1-9]|1[0-2])$/.test(p || '') ? p : f2(new Date().getMonth() + 1); };
  const ano = () => { const p = dash.params().ano; return p === 'todos' ? 'todos' : /^\d{4}$/.test(p || '') ? p : String(new Date().getFullYear()); };
  const rotuloPeriodo = () => {
    const m = mes(), a = ano();
    if (m === 'todos' && a === 'todos') return 'todo o período';
    if (m === 'todos') return `ano de ${a}`;
    if (a === 'todos') return `${nomesMes[+m - 1]} de todos os anos`;
    return `${nomesMes[+m - 1]} de ${a}`;
  };
  // Um mês de um ano: barras por dia. Qualquer outro recorte: barras por mês.
  const faixa = () => {
    const m = mes(), a = ano();
    if (m === 'todos' || a === 'todos') return null;
    return { ini: `${a}-${m}-01`, fim: `${a}-${m}-${f2(new Date(+a, +m, 0).getDate())}` };
  };
  const mesesEntre = (de, ate) => {
    const out = [];
    let y = +de.slice(0, 4), m = +de.slice(5, 7);
    while (`${y}-${f2(m)}` <= ate) { out.push(`${y}-${f2(m)}`); m += 1; if (m > 12) { m = 1; y += 1; } }
    return out;
  };
  const semana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
  const dm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  const diaSemana = (s) => semana[new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay()];
  const mesRotulo = (k) => `${meses[+k.slice(5, 7) - 1]}/${k.slice(2, 4)}`;
  const curto = (v) => {
    const a = Math.abs(v);
    const n = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (a >= 1e6) return `R$ ${n(v / 1e6)} mi`;
    if (a >= 1e3) return `R$ ${n(v / 1e3)} mil`;
    return moeda.format(v);
  };
  const ordem = { 'As Built': 0, 'Satélite': 1, 'Cadastro': 2 };
  // Cores vêm de variáveis CSS para acompanhar o tema claro/escuro.
  const AZUL = 'var(--ce-azul)';
  const familias = {
    'As Built': ['var(--fo-ab-1)', 'var(--fo-ab-2)', 'var(--fo-ab-3)', 'var(--fo-ab-4)'],
    'Satélite': ['var(--fo-sat-1)', 'var(--fo-sat-2)', 'var(--fo-sat-3)', 'var(--fo-sat-4)'],
    'Cadastro': ['var(--fo-cad-1)', 'var(--fo-cad-2)', 'var(--fo-cad-3)', 'var(--fo-cad-4)'],
  };
  const classeProc = (p) => ({ 'As Built': 'fo-p-ab', 'Satélite': 'fo-p-sat', 'Cadastro': 'fo-p-cad' }[p] || 'fo-p-outro');
  const serie = (r) => `${r.analista} · ${r.processo}`;
  const series = (rows) => {
    const total = new Map();
    const vistas = new Map();
    for (const r of rows) {
      total.set(serie(r), (total.get(serie(r)) || 0) + (r.finalizadas || 0));
      if (!vistas.has(serie(r))) vistas.set(serie(r), r);
    }
    const usados = {};
    return [...vistas.values()]
      .sort((a, b) => (ordem[a.processo] ?? 9) - (ordem[b.processo] ?? 9) || total.get(serie(b)) - total.get(serie(a)) || a.analista.localeCompare(b.analista))
      .map((r) => {
        const fam = familias[r.processo] || ['#8A94A6'];
        const i = (usados[r.processo] = (usados[r.processo] ?? -1) + 1);
        return { nome: serie(r), cor: fam[i % fam.length] };
      });
  };
  const dias = (ini, fim) => {
    const out = [];
    const d = new Date(+ini.slice(0, 4), +ini.slice(5, 7) - 1, +ini.slice(8, 10));
    while (isoLocal(d) <= fim) { out.push(isoLocal(d)); d.setDate(d.getDate() + 1); }
    return out;
  };
  // Põe o texto de status num desenho; devolve true quando há dados para desenhar.
  const pronto = (el, d, erro) => {
    if (d.status === 'loading') return false;
    el.classList.remove('dash-skeleton');
    if (d.status === 'ok') return true;
    el.replaceChildren();
    const p = document.createElement('p');
    p.className = d.status === 'error' ? 'fo-erro' : 'fo-vazio';
    p.textContent = d.status === 'error' ? erro : '—';
    el.append(p);
    return false;
  };
  const valor = (nome, fonte, campo, fmt) => dash.draw(nome, (el) => {
    const d = dash.data(fonte);
    if (d.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.textContent = d.status === 'ok' && d.data && d.data[0] ? fmt(d.data[0][campo]) : '—';
  });
  // Tabelas: em erro, uma linha avisando; carregando, mantém o que havia. Devolve true quando não há dados para desenhar.
  const falha = (tb, d, colunas, texto) => {
    if (d.status === 'ok') return false;
    if (d.status === 'loading') return true;
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = colunas;
    td.className = d.status === 'error' ? 'fo-erro' : 'fo-vazio';
    td.textContent = d.status === 'error' ? texto : '—';
    tr.append(td);
    tb.replaceChildren(tr);
    return true;
  };
  const celula = (tr, texto, classe) => {
    const td = document.createElement('td');
    td.textContent = texto;
    if (classe) td.className = classe;
    tr.append(td);
    return td;
  };
  return {
    brl: (v) => moeda.format(v ?? 0), int: (v) => inteiro.format(v ?? 0), curto, dmy, dm, diaSemana, mesRotulo,
    hoje, dia, mes, ano, nomesMes, rotuloPeriodo, faixa, mesesEntre, ordem, AZUL, classeProc, serie, series, dias, pronto, valor, falha, celula,
  };
})();

// ----- Rótulos -----
// Com dia escolhido mostra o dia; com a data limpa mostra o mês/ano dos filtros.
dash.draw('dia-rotulo', (el) => {
  const d = dash.params().dia;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) { el.textContent = FO.rotuloPeriodo(); return; }
  el.textContent = d === FO.hoje() ? `hoje (${FO.dmy(d)})` : `${FO.diaSemana(d)}, ${FO.dmy(d)}`;
});
dash.draw('per-rotulo', (el) => { el.textContent = FO.rotuloPeriodo(); });
dash.draw('prod-rotulo', (el) => {
  const d = dash.params().dia;
  el.textContent = /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `${FO.diaSemana(d)}, ${FO.dmy(d)}` : FO.rotuloPeriodo();
});
dash.draw('ano-rotulo', (el) => { el.textContent = FO.ano() === 'todos' ? 'todos os anos' : `ano de ${FO.ano()}`; });
dash.draw('granularidade', (el) => { el.textContent = FO.faixa() ? 'dia' : 'mês'; });

// ----- Números -----
FO.valor('r-ini', 'dia_total', 'iniciadas', FO.int);
FO.valor('r-fim', 'dia_total', 'finalizadas', FO.int);
FO.valor('k-enviadas', 'envios', 'enviadas', FO.int);
FO.valor('k-valor', 'envios', 'valor_enviado', FO.brl);
FO.valor('k-aguardando', 'envios', 'aguardando', FO.int);
FO.valor('k-valor-aguardando', 'envios', 'valor_aguardando', FO.brl);
FO.valor('k-tot-n', 'envios', 'enviadas_total', FO.int);
FO.valor('k-tot-valor', 'envios', 'valor_total_enviado', FO.brl);
FO.valor('n-sem-valor', 'envios', 'enviadas_sem_valor', FO.int);
FO.valor('n-ag-sem-valor', 'envios', 'aguardando_sem_valor', FO.int);
FO.valor('n-sem-data', 'envios', 'enviadas_sem_data', FO.int);
dash.draw('alertas-n', (el) => {
  const d = dash.data('alertas_n');
  if (d.status === 'loading') return;
  el.classList.remove('dash-skeleton');
  el.textContent = d.status === 'ok' && d.data != null ? FO.int(d.data) : '—';
});

// ----- Avisos que só aparecem quando há o que avisar -----
dash.onData(() => {
  const e = dash.data('envios');
  const r = e.status === 'ok' && e.data && e.data[0];
  const mostra = (id, sim) => document.querySelectorAll(`#${id}`).forEach((p) => { p.hidden = !sim; });
  mostra('nota-sem-valor', r && r.enviadas_sem_valor > 0);
  mostra('nota-ag-sem-valor', r && r.aguardando_sem_valor > 0);
  mostra('nota-sem-data', r && r.enviadas_sem_data > 0);
  const t = dash.data('dia_obras');
  mostra('dia-vazio', t.status === 'ok' && t.data.length === 0);
  mostra('tabela-dia-caixa', !(t.status === 'ok' && t.data.length === 0));
  const pd = dash.data('por_dia');
  mostra('por-dia-vazio', pd.status === 'ok' && pd.data.length === 0);
  const a = dash.data('alertas');
  mostra('alertas-ok', a.status === 'ok' && a.data.length === 0);
});

// ----- Filtros -----
dash.onData(() => {
  document.querySelectorAll('#f-dia').forEach((el) => { if (document.activeElement !== el) el.value = dash.params().dia || ''; });
  document.querySelectorAll('#f-mes').forEach((el) => { if (document.activeElement !== el) el.value = FO.mes(); });
});
document.querySelectorAll('#f-dia').forEach((el) => {
  // Data apagada: volta tudo para o mês e ano dos filtros.
  el.addEventListener('change', () => {
    if (!el.value) dash.setParams({ dia: null });
    else if (el.validity.valid) dash.setParams({ dia: el.value });
  });
  el.addEventListener('blur', () => { el.value = dash.params().dia || ''; });
});
document.querySelectorAll('#f-hoje').forEach((b) => b.addEventListener('click', () => dash.setParams({ dia: FO.hoje() })));
document.querySelectorAll('#f-mes').forEach((el) => el.addEventListener('change', () => dash.setParams({ mes: el.value })));
// Filtro Ano: as opções vêm dos anos que aparecem na planilha.
dash.draw('ano-opcoes', (sel) => {
  const d = dash.data('anos');
  const anos = d.status === 'ok' && Array.isArray(d.data) ? d.data.map((r) => String(r.ano)) : [];
  const atual = FO.ano();
  if (atual !== 'todos' && !anos.includes(atual)) anos.unshift(atual);
  sel.replaceChildren(new Option('Todos os anos', 'todos'), ...anos.map((a) => new Option(a, a)));
  sel.value = atual;
  sel.onchange = () => dash.setParams({ ano: sel.value });
});
// Clique num mês de um gráfico: filtra o painel por aquele mês e ano.
const filtraMes = (chaveMes) => dash.setParams({ mes: chaveMes.slice(5, 7), ano: chaveMes.slice(0, 4) });

// ----- Gráfico: valor enviado por mês -----
dash.draw('chart-envios-mes', (el) => {
  const d = dash.data('envios_mes');
  if (!FO.pronto(el, d, 'Não foi possível carregar os envios.')) return;
  el.replaceChildren();
  const rows = d.data;
  if (!rows.length) {
    const p = document.createElement('p'); p.className = 'fo-vazio'; p.textContent = 'Nenhuma obra enviada com Data do Envio.'; el.append(p); return;
  }
  const W = Math.max(280, el.clientWidth || 600), H = Math.max(180, el.clientHeight || 230);
  const m = { t: 24, r: 8, b: 40, l: 8 };
  const x = d3.scaleBand().domain(rows.map((r) => r.mes)).range([m.l, W - m.r]).padding(0.25);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.valor) || 1]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', `Valor enviado por mês: ${rows.map((r) => `${FO.mesRotulo(r.mes)} ${FO.brl(r.valor)} (${r.obras} obras)`).join('; ')}`);
  svg.append('g').attr('class', 'fo-grid').selectAll('line').data(y.ticks(4)).join('line')
    .attr('x1', m.l).attr('x2', W - m.r).attr('y1', (v) => y(v)).attr('y2', (v) => y(v));
  const tip = d3.select(el).append('div').attr('class', 'fo-tip').style('opacity', 0);
  const g = svg.append('g').selectAll('g').data(rows).join('g');
  g.append('rect').attr('class', 'fo-barra').attr('x', (r) => x(r.mes)).attr('width', x.bandwidth())
    .attr('y', (r) => y(r.valor)).attr('height', (r) => Math.max(0, y(0) - y(r.valor))).attr('rx', 2)
    .style('fill', (r) => (FO.mes() === 'todos' || r.mes.slice(5, 7) === FO.mes() ? FO.AZUL : 'var(--fo-apagada)'));
  const mostraRotulo = x.bandwidth() >= 44;
  g.append('text').attr('class', 'fo-rotulo-barra').attr('x', (r) => x(r.mes) + x.bandwidth() / 2).attr('y', (r) => y(r.valor) - 6)
    .attr('text-anchor', 'middle').text((r) => (mostraRotulo ? FO.curto(r.valor) : ''));
  g.append('text').attr('class', 'fo-eixo-x').attr('x', (r) => x(r.mes) + x.bandwidth() / 2).attr('y', H - m.b + 16)
    .attr('text-anchor', 'middle').text((r) => FO.mesRotulo(r.mes));
  g.append('text').attr('class', 'fo-eixo-x fo-eixo-x2').attr('x', (r) => x(r.mes) + x.bandwidth() / 2).attr('y', H - m.b + 31)
    .attr('text-anchor', 'middle').text((r) => (x.bandwidth() >= 36 ? `${r.obras} obras` : r.obras));
  g.append('rect').attr('x', (r) => x(r.mes) - (x.step() - x.bandwidth()) / 2).attr('width', x.step())
    .attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointerenter pointermove', (ev, r) => {
      const [px, py] = d3.pointer(ev, el);
      tip.style('opacity', 1); tip.selectAll('*').remove();
      tip.append('div').attr('class', 'fo-tip-t').text(FO.mesRotulo(r.mes));
      tip.append('div').text(`${FO.brl(r.valor)} · ${r.obras} ${r.obras === 1 ? 'obra' : 'obras'}`);
      const tw = tip.node().offsetWidth;
      tip.style('left', `${Math.min(Math.max(0, px + 12), W - tw)}px`).style('top', `${Math.max(0, py - 48)}px`);
    })
    .on('pointerleave', () => tip.style('opacity', 0))
    .style('cursor', 'pointer')
    .on('click', (ev, r) => filtraMes(r.mes));
});

// ----- Tabela do dia -----
const SHEET = `https://docs.google.com/spreadsheets/d/${window.FO_PLANILHA || '1_9JevqDYO5cd7RfW8GXgk4XEu8rHNJjeoQHH5hayhfg'}/edit#gid=0&range=`;
dash.draw('dia-tabela', (tb) => {
  const d = dash.data('dia_obras');
  if (FO.falha(tb, d, 7, 'Não foi possível carregar as obras do dia.')) return;
  const dia = FO.dia();
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    tr.dataset.key = encodeURIComponent(r.id);
    FO.celula(tr, r.processo, `fo-proc ${FO.classeProc(r.processo)}`);
    FO.celula(tr, r.analista);
    const td = document.createElement('td');
    const a = document.createElement('a');
    a.href = `${SHEET}A${Number(r.linha)}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = r.sap || '—';
    a.title = `Abrir a linha ${r.linha} na planilha`;
    td.append(a); tr.append(td);
    FO.celula(tr, r.nota || '—');
    FO.celula(tr, FO.dmy(r.inicio), r.inicio === dia ? 'fo-destaque' : '');
    FO.celula(tr, FO.dmy(r.termino), r.termino === dia ? 'fo-destaque' : '');
    const s = FO.celula(tr, r.situacao);
    s.className = r.situacao === 'Iniciou' ? 'fo-tag' : 'fo-tag fo-tag-ok';
    return tr;
  }));
});

// ----- Gráfico e legenda de produção por dia -----
dash.draw('legenda-por-dia', (el) => {
  const d = dash.data('por_dia');
  if (d.status !== 'ok') { el.replaceChildren(); return; }
  el.replaceChildren(...FO.series(d.data.filter((r) => r.finalizadas > 0)).map((s) => {
    const item = document.createElement('span');
    item.className = 'fo-leg';
    const cor = document.createElement('i'); cor.style.background = s.cor;
    item.append(cor, document.createTextNode(s.nome));
    return item;
  }));
});

dash.draw('chart-por-dia', (el) => {
  const d = dash.data('por_dia');
  if (!FO.pronto(el, d, 'Não foi possível carregar a produção por dia.')) return;
  el.replaceChildren();
  const fin = d.data.filter((r) => r.finalizadas > 0);
  if (!fin.length) {
    const p = document.createElement('p'); p.className = 'fo-vazio'; p.textContent = 'Nenhuma obra finalizada no período.'; el.append(p); return;
  }
  const f = FO.faixa();
  const porMes = !f;
  const chave = (r) => (porMes ? r.dia.slice(0, 7) : r.dia);
  const presentes = [...new Set(fin.map(chave))].sort();
  let baldes;
  if (!porMes) baldes = FO.dias(f.ini, f.fim);
  else if (FO.ano() !== 'todos') baldes = Array.from({ length: 12 }, (_, i) => `${FO.ano()}-${String(i + 1).padStart(2, '0')}`);
  else if (FO.mes() !== 'todos') baldes = presentes;
  else baldes = FO.mesesEntre(presentes[0], presentes[presentes.length - 1]);
  const ser = FO.series(fin);
  const tabela = baldes.map((b) => {
    const o = { b };
    for (const s of ser) o[s.nome] = 0;
    return o;
  });
  const idx = new Map(tabela.map((o, i) => [o.b, i]));
  for (const r of fin) { const i = idx.get(chave(r)); if (i != null) tabela[i][FO.serie(r)] += r.finalizadas; }
  const pilhas = d3.stack().keys(ser.map((s) => s.nome))(tabela);
  const total = (o) => ser.reduce((s, x) => s + o[x.nome], 0);
  const W = Math.max(280, el.clientWidth || 600), H = Math.max(180, el.clientHeight || 240);
  const m = { t: 18, r: 8, b: 26, l: 28 };
  const x = d3.scaleBand().domain(baldes).range([m.l, W - m.r]).padding(0.2);
  const y = d3.scaleLinear().domain([0, Math.max(1, d3.max(tabela, total))]).nice().range([H - m.b, m.t]);
  const rot = (b) => (porMes ? FO.mesRotulo(b) : FO.dm(b));
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', `Obras finalizadas por ${porMes ? 'mês' : 'dia'}: ${tabela.filter((o) => total(o) > 0).map((o) => `${rot(o.b)} ${total(o)}`).join('; ')}`);
  const ticks = y.ticks(4).filter((v) => Number.isInteger(v));
  svg.append('g').attr('class', 'fo-grid').selectAll('line').data(ticks).join('line')
    .attr('x1', m.l).attr('x2', W - m.r).attr('y1', (v) => y(v)).attr('y2', (v) => y(v));
  svg.append('g').selectAll('text').data(ticks).join('text').attr('class', 'fo-eixo-y')
    .attr('x', m.l - 6).attr('y', (v) => y(v)).attr('dy', '0.32em').attr('text-anchor', 'end').text((v) => v);
  svg.append('g').selectAll('g').data(pilhas).join('g').style('fill', (p, i) => ser[i].cor)
    .selectAll('rect').data((p) => p).join('rect')
    .attr('x', (s) => x(s.data.b)).attr('width', x.bandwidth())
    .attr('y', (s) => y(s[1])).attr('height', (s) => Math.max(0, y(s[0]) - y(s[1])));
  if (x.bandwidth() >= 14) {
    svg.append('g').selectAll('text').data(tabela.filter((o) => total(o) > 0)).join('text').attr('class', 'fo-rotulo-barra')
      .attr('x', (o) => x(o.b) + x.bandwidth() / 2).attr('y', (o) => y(total(o)) - 4).attr('text-anchor', 'middle').text((o) => total(o));
  }
  const passo = Math.max(1, Math.ceil((baldes.length * 40) / (W - m.l - m.r)));
  svg.append('g').selectAll('text').data(baldes.filter((b, i) => (baldes.length - 1 - i) % passo === 0)).join('text').attr('class', 'fo-eixo-x')
    .attr('x', (b) => x(b) + x.bandwidth() / 2).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text(rot);
  const tip = d3.select(el).append('div').attr('class', 'fo-tip').style('opacity', 0);
  svg.append('g').selectAll('rect').data(tabela).join('rect')
    .attr('x', (o) => x(o.b) - (x.step() - x.bandwidth()) / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b)
    .style('fill', 'transparent')
    .on('pointerenter pointermove', (ev, o) => {
      const [px, py] = d3.pointer(ev, el);
      tip.style('opacity', 1); tip.selectAll('*').remove();
      tip.append('div').attr('class', 'fo-tip-t').text(porMes ? FO.mesRotulo(o.b) : `${FO.diaSemana(o.b)}, ${FO.dmy(o.b)}`);
      const linhas = ser.filter((s) => o[s.nome] > 0);
      if (!linhas.length) tip.append('div').text('Nenhuma finalizada');
      for (const s of linhas) {
        const l = tip.append('div').attr('class', 'fo-tip-l');
        l.append('i').style('background', s.cor);
        l.append('span').text(`${s.nome}: ${o[s.nome]}`);
      }
      const tw = tip.node().offsetWidth;
      tip.style('left', `${Math.min(Math.max(0, px + 12), W - tw)}px`).style('top', `${Math.max(0, py - 60)}px`);
    })
    .on('pointerleave', () => tip.style('opacity', 0))
    .style('cursor', 'pointer')
    .on('click', (ev, o) => {
      if (porMes) { filtraMes(o.b); return; }
      dash.setParams({ dia: o.b });
    });
});

// ----- Gráfico: produção por analista (barras por processo) -----
dash.draw('chart-analistas', (el) => {
  const d = dash.data('dia_resumo');
  if (!FO.pronto(el, d, 'Não foi possível carregar a produção dos analistas.')) return;
  el.replaceChildren();
  const procs = ['As Built', 'Satélite', 'Cadastro'];
  const cor = { 'As Built': 'var(--fo-ab-1)', 'Satélite': 'var(--fo-sat-1)', 'Cadastro': 'var(--fo-cad-1)' };
  const por = new Map();
  for (const r of d.data) {
    if (!por.has(r.analista)) por.set(r.analista, { analista: r.analista, total: 0 });
    const a = por.get(r.analista);
    a[r.processo] = r; a.total += r.finalizadas + r.iniciadas;
  }
  const lista = [...por.values()].filter((a) => a.total > 0).sort((a, b) => b.total - a.total);
  if (!lista.length) {
    const p = document.createElement('p'); p.className = 'fo-vazio'; p.textContent = 'Nenhuma obra iniciada ou finalizada nesse período.'; el.append(p); return;
  }
  // Uma linha por analista e processo com movimento; em cada linha, barra cheia = finalizou e barra clara = iniciou.
  const claro = { 'As Built': 'var(--fo-ab-ini)', 'Satélite': 'var(--fo-sat-ini)', 'Cadastro': 'var(--fo-cad-ini)' };
  const itens = [];
  for (const a of lista) for (const p of procs) if (a[p] && (a[p].finalizadas || a[p].iniciadas)) itens.push({ a: a.analista, p, r: a[p], primeiro: !itens.some((i) => i.a === a.analista) });
  const W = Math.max(280, el.clientWidth || 500);
  const H = Math.max(200, el.clientHeight || 260);
  const m = { t: 4, r: 70, b: 4, l: 168 };
  const y = d3.scaleBand().domain(itens.map((i) => `${i.a}|${i.p}`)).range([m.t, H - m.b]).paddingInner(0.22).paddingOuter(0.05);
  const max = d3.max(itens, (i) => Math.max(i.r.finalizadas, i.r.iniciadas)) || 1;
  const x = d3.scaleLinear().domain([0, max]).range([m.l, W - m.r]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', `Produção por analista: ${itens.map((i) => `${i.a} ${i.p}: finalizou ${i.r.finalizadas}, iniciou ${i.r.iniciadas}`).join('; ')}`);
  const tip = d3.select(el).append('div').attr('class', 'fo-tip').style('opacity', 0);
  // separadores entre analistas
  svg.append('g').selectAll('line').data(itens.filter((i, k) => i.primeiro && k > 0)).join('line').attr('class', 'fo-sep')
    .attr('x1', 0).attr('x2', W).attr('y1', (i) => y(`${i.a}|${i.p}`) - (y.step() - y.bandwidth()) / 2).attr('y2', (i) => y(`${i.a}|${i.p}`) - (y.step() - y.bandwidth()) / 2);
  const g = svg.append('g').selectAll('g').data(itens).join('g').attr('transform', (i) => `translate(0,${y(`${i.a}|${i.p}`)})`);
  const bh = y.bandwidth() / 2;
  g.append('text').attr('class', 'fo-an-nome').attr('x', 0).attr('y', bh).attr('dy', '0.35em').text((i) => (i.primeiro ? i.a : ''));
  g.append('text').attr('class', 'fo-an-proc').attr('x', m.l - 8).attr('y', bh).attr('dy', '0.35em').attr('text-anchor', 'end').text((i) => i.p)
    .style('fill', (i) => ({ 'As Built': 'var(--fo-ab-txt)', 'Satélite': 'var(--fo-sat-txt)', 'Cadastro': 'var(--fo-cad-txt)' }[i.p]));
  g.append('rect').attr('x', m.l).attr('y', 0).attr('height', bh - 1).attr('rx', 2)
    .attr('width', (i) => Math.max(i.r.finalizadas ? 3 : 0, x(i.r.finalizadas) - m.l)).style('fill', (i) => cor[i.p]);
  g.append('rect').attr('x', m.l).attr('y', bh + 1).attr('height', bh - 1).attr('rx', 2)
    .attr('width', (i) => Math.max(i.r.iniciadas ? 3 : 0, x(i.r.iniciadas) - m.l)).style('fill', (i) => claro[i.p]);
  g.append('text').attr('class', 'fo-rotulo-barra').attr('x', (i) => x(i.r.finalizadas) + 6).attr('y', bh / 2).attr('dy', '0.35em').text((i) => `${i.r.finalizadas} finalizou`);
  g.append('text').attr('class', 'fo-rotulo-ini').attr('x', (i) => x(i.r.iniciadas) + 6).attr('y', bh * 1.5).attr('dy', '0.35em').text((i) => `${i.r.iniciadas} iniciou`);
  g.append('rect').attr('x', 0).attr('y', 0).attr('height', y.bandwidth()).attr('width', W).style('fill', 'transparent')
    .on('pointerenter pointermove', (ev, i) => {
      const [px, py] = d3.pointer(ev, el);
      tip.style('opacity', 1); tip.selectAll('*').remove();
      tip.append('div').attr('class', 'fo-tip-t').text(`${i.a} · ${i.p}`);
      tip.append('div').text(`Finalizou ${i.r.finalizadas} · Iniciou ${i.r.iniciadas}`);
      const tw = tip.node().offsetWidth;
      tip.style('left', `${Math.min(Math.max(0, px + 12), W - tw)}px`).style('top', `${Math.max(0, py - 48)}px`);
    })
    .on('pointerleave', () => tip.style('opacity', 0));
});

// ----- Tabela de produção por dia -----
dash.draw('pordia-tabela', (tb) => {
  const d = dash.data('por_dia');
  if (FO.falha(tb, d, 5, 'Não foi possível carregar a produção por dia.')) return;
  const escolhido = FO.dia();
  let anterior = null;
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    tr.dataset.key = encodeURIComponent(r.chave);
    tr.className = 'fo-clicavel';
    if (r.dia !== anterior) tr.classList.add('fo-novo-dia');
    if (r.dia === escolhido) tr.classList.add('fo-escolhido');
    FO.celula(tr, r.dia !== anterior ? `${FO.diaSemana(r.dia)}, ${FO.dmy(r.dia)}` : '');
    anterior = r.dia;
    FO.celula(tr, r.analista);
    FO.celula(tr, r.processo, `fo-proc ${FO.classeProc(r.processo)}`);
    FO.celula(tr, FO.int(r.iniciadas), 'fo-num');
    FO.celula(tr, FO.int(r.finalizadas), 'fo-num');
    tr.tabIndex = 0;
    const abre = () => dash.setParams({ dia: r.dia });
    tr.addEventListener('click', abre);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') abre(); });
    return tr;
  }));
});

// ----- Tema claro / escuro (fica salvo neste navegador) -----
(() => {
  const ler = () => { try { return localStorage.getItem('fo-tema'); } catch (e) { return null; } };
  const grava = (t) => { try { localStorage.setItem('fo-tema', t); } catch (e) { /* sem armazenamento: só nesta visita */ } };
  let sistema = false;
  try { sistema = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { sistema = false; }
  let tema = ler() || (sistema ? 'escuro' : 'claro');
  const aplica = () => {
    const escuro = tema === 'escuro';
    document.querySelectorAll('.fo').forEach((r) => r.classList.toggle('fo-escuro', escuro));
    document.documentElement.classList.toggle('fo-escuro-raiz', escuro);
    document.querySelectorAll('#f-tema').forEach((b) => {
      b.textContent = escuro ? '☀ Modo claro' : '☾ Modo escuro';
      b.setAttribute('aria-pressed', String(escuro));
    });
  };
  aplica();
  document.querySelectorAll('#f-tema').forEach((b) => b.addEventListener('click', () => {
    tema = tema === 'escuro' ? 'claro' : 'escuro';
    grava(tema);
    aplica();
  }));
})();

// ----- Datas para corrigir -----
dash.draw('alertas-tabela', (tb) => {
  const d = dash.data('alertas');
  if (FO.falha(tb, d, 5, 'Não foi possível conferir as datas.')) return;
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    tr.dataset.key = encodeURIComponent(r.id);
    const td = document.createElement('td');
    const a = document.createElement('a');
    a.href = `${SHEET}A${Number(r.linha)}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = String(r.linha);
    td.append(a); td.className = 'fo-num'; tr.append(td);
    FO.celula(tr, r.sap || '—');
    FO.celula(tr, r.campo);
    FO.celula(tr, r.valor);
    FO.celula(tr, r.problema);
    return tr;
  }));
});

// ===== Mini motor do painel =====
// Guarda os filtros na URL, calcula os dados a partir da planilha e redesenha a tela.
window.dash = (() => {
  const loaders = {}, calcs = {}, draws = {}, ouvintes = [];
  let estado = { status: 'loading' };   // situação da leitura da planilha
  let base = null;                       // linhas da aba BASE
  let cache = {};

  // ----- Filtros (dia, mes, ano) ficam na URL, para dar para mandar o link já filtrado -----
  const lerParams = () => {
    const q = new URLSearchParams(location.search);
    return { dia: q.get('dia') || '', mes: q.get('mes') || '', ano: q.get('ano') || '' };
  };
  let params = lerParams();
  const params_ = () => ({ ...params });
  const setParams = (novo) => {
    for (const [k, v] of Object.entries(novo)) params[k] = v == null ? '' : String(v);
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    const s = q.toString();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
    render();
  };
  window.addEventListener('popstate', () => { params = lerParams(); render(); });

  // ----- Dados -----
  const data = (nome) => {
    if (estado.status === 'loading') return { status: 'loading' };
    if (estado.status === 'error' && !base) return { status: 'error', error: estado.error };
    if (nome in cache) return cache[nome];
    let r;
    try {
      if (nome === 'base') r = { status: 'ok', data: base };
      else if (calcs[nome]) {
        const c = calcs[nome];
        const entradas = c.inputs.map((i) => {
          const d = data(i);
          if (d.status !== 'ok') throw new Error(d.error || `sem dados de ${i}`);
          return d.data;
        });
        r = { status: 'ok', data: c.fn(...entradas) };
      } else r = { status: 'error', error: `"${nome}" não existe` };
    } catch (e) {
      console.error(nome, e);
      r = { status: 'error', error: e.message };
    }
    cache[nome] = r;
    return r;
  };

  // Recebe a resposta da API e passa pelo leitor da aba BASE.
  const receber = (resposta) => {
    const l = loaders.base;
    const out = l.fn({ answer: resposta });
    base = out.rows;
    estado = { status: 'ok' };
    render();
  };
  const falhar = (erro) => {
    estado = { status: 'error', error: erro };
    render();
  };

  // ----- Desenho -----
  let agendado = false;
  const render = () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => {
      agendado = false;
      cache = {};
      for (const [nome, fn] of Object.entries(draws)) {
        document.querySelectorAll(`[data-draw="${nome}"]`).forEach((el) => {
          try { fn(el); } catch (e) { console.error('desenho', nome, e); }
        });
      }
      for (const f of ouvintes) { try { f(); } catch (e) { console.error(e); } }
    });
  };
  let largura = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - largura) < 4) return;
    largura = window.innerWidth;
    clearTimeout(render.t);
    render.t = setTimeout(render, 150);
  });

  return {
    loader: (nome, def) => { loaders[nome] = def; },
    calc: (nome, def) => { calcs[nome] = def; },
    draw: (nome, fn) => { draws[nome] = fn; render(); },
    onData: (fn) => { ouvintes.push(fn); render(); },
    data,
    params: params_,
    setParams,
    receber,
    falhar,
    render,
  };
})();

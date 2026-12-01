// ===== Leitura ao vivo da planilha =====
// Busca /api/dados ao abrir, a cada minuto e quando a aba volta a ficar visível.
(() => {
  const INTERVALO = 60 * 1000;
  const el = (id) => document.getElementById(id);
  const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const quando = (d) => {
    const hoje = new Date();
    const mesmoDia = d.toDateString() === hoje.toDateString();
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (mesmoDia) return `hoje às ${h}`;
    if (d.toDateString() === ontem.toDateString()) return `ontem às ${h}`;
    return `${d.toLocaleDateString('pt-BR')} às ${h}`;
  };

  let temDados = false;
  let ultimaEdicao = null;
  let carregando = false;

  const status = (estado, texto) => {
    const s = el('fo-status');
    if (!s) return;
    s.dataset.estado = estado;
    el('fo-status-texto').textContent = texto;
  };

  const mostraEdicao = () => {
    const e = el('fo-editado');
    if (!e) return;
    if (!ultimaEdicao) { e.hidden = true; return; }
    e.hidden = false;
    el('fo-editado-quando').textContent = quando(new Date(ultimaEdicao.em)) + (ultimaEdicao.por ? ` por ${ultimaEdicao.por}` : '');
  };

  const buscar = async () => {
    if (carregando) return;
    carregando = true;
    status('lendo', temDados ? 'Atualizando…' : 'Lendo a planilha…');
    try {
      const r = await fetch('/api/dados', { cache: 'no-store' });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok || corpo.erro) throw new Error(corpo.erro || `Erro ${r.status}`);
      ultimaEdicao = corpo.editadoEm ? { em: corpo.editadoEm, por: corpo.editadoPor || '' } : null;
      dash.receber(corpo);
      temDados = true;
      status('ok', `Ao vivo · lido às ${hora(new Date(corpo.lidoEm || Date.now()))}`);
      mostraEdicao();
    } catch (e) {
      console.error(e);
      if (!temDados) dash.falhar(e.message);
      status('erro', temDados ? `Sem conexão com a planilha (${e.message}) · mostrando a última leitura` : `Não consegui ler a planilha: ${e.message}`);
    } finally {
      carregando = false;
    }
  };

  buscar();
  setInterval(() => { if (!document.hidden) buscar(); }, INTERVALO);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
  const b = el('fo-atualizar');
  if (b) b.addEventListener('click', buscar);
  // Mantém o "hoje às…" certo quando vira o dia.
  setInterval(mostraEdicao, 60 * 1000);
})();

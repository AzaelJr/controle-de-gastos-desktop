// Controle de Gastos — versão desktop (Electron)
// Dados salvos localmente no computador (arquivo JSON na pasta do usuário).
// Sem servidor e sem sincronização com os apps de orçamento do Muse.

const CATEGORIAS = [
  'GAMES',
  'Serviços',
  'Hardwares',
  'Montagem de PC',
  'Montagem de Watercooler',
  'Impostos, Pensão e Contribuições'
];

const CORES = ['#2e7d32', '#1565c0', '#ef6c00', '#6a1b9a', '#00838f', '#b8860b', '#c62828', '#5d4037'];
const LUANNA = {
  nome: 'Luanna Arantes Nilo',
  categoria: 'Impostos, Pensão e Contribuições',
  dia: 30,
  descricao: 'Pix — Luanna Arantes Nilo'
};

let state = { transactions: [] };
let mesExibido = inicioDoMes(new Date());
let editandoId = null;
let modoGrafico = 'saida'; // 'entrada' | 'saida'

const $ = (id) => document.getElementById(id);
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function inicioDoMes(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function chaveMes(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function parseValor(texto) {
  if (!texto) return NaN;
  const limpo = String(texto).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
  return parseFloat(limpo);
}

function formataValorInput(input) {
  const v = parseValor(input.value);
  if (!isNaN(v)) input.value = v.toFixed(2).replace('.', ',');
}

// ---------- persistência local ----------
async function carregar() {
  try {
    if (window.api) {
      state = await window.api.loadData();
    } else {
      const raw = localStorage.getItem('controle-de-gastos');
      if (raw) state = JSON.parse(raw);
    }
  } catch (e) { console.error(e); }
  if (!Array.isArray(state.transactions)) state.transactions = [];
}

async function salvar() {
  if (window.api) await window.api.saveData(state);
  else localStorage.setItem('controle-de-gastos', JSON.stringify(state));
}

// ---------- render ----------
function transacoesDoMes() {
  const chave = chaveMes(mesExibido);
  return state.transactions
    .filter((t) => (t.data || '').slice(0, 7) === chave)
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
}

function render() {
  $('mesAtual').textContent =
    MESES[mesExibido.getMonth()] + ' de ' + mesExibido.getFullYear();

  const lista = transacoesDoMes();
  const entradas = lista.filter((t) => t.tipo === 'entrada').reduce((s, t) => s + t.valor, 0);
  const saidas = lista.filter((t) => t.tipo === 'saida').reduce((s, t) => s + t.valor, 0);
  $('totalEntradas').textContent = BRL.format(entradas);
  $('totalSaidas').textContent = BRL.format(saidas);
  $('saldoMes').textContent = BRL.format(entradas - saidas);

  $('semLancamentos').hidden = lista.length > 0;
  $('listaLancamentos').innerHTML = lista.map((t) => `
    <li>
      <div class="item-info">
        <strong>${escapeHtml(t.descricao)}</strong>
        <small>${escapeHtml(t.categoria)} · ${formatarData(t.data)}</small>
      </div>
      <span class="item-valor ${t.tipo}">${t.tipo === 'entrada' ? '+' : '−'} ${BRL.format(t.valor)}</span>
      <div class="item-acoes">
        <button class="btn" data-editar="${t.id}">Editar</button>
        <button class="btn perigo" data-excluir="${t.id}">Excluir</button>
      </div>
    </li>`).join('');

  renderStatusLuanna();
  desenharPizza();
  desenharBarras();
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatarData(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

// ---------- regra Luanna ----------
function luannaLancadaNoMes() {
  const chave = chaveMes(mesExibido);
  return state.transactions.some((t) =>
    t.regra === 'luanna' && (t.data || '').slice(0, 7) === chave);
}

function renderStatusLuanna() {
  const btn = $('btnLancarLuanna');
  if (luannaLancadaNoMes()) {
    $('statusLuanna').textContent = 'Já lançado neste mês.';
    btn.disabled = true;
    btn.textContent = 'Lançado';
  } else {
    $('statusLuanna').textContent = 'Ainda não lançado neste mês.';
    btn.disabled = false;
    btn.textContent = 'Lançar';
  }
}

function lancarLuanna() {
  if (luannaLancadaNoMes()) return;
  const valorTexto = prompt('Valor do Pix para Luanna Arantes Nilo (R$):', '');
  if (valorTexto === null) return;
  const valor = parseValor(valorTexto);
  if (isNaN(valor) || valor <= 0) { alert('Informe um valor válido.'); return; }

  const ano = mesExibido.getFullYear();
  const mes = mesExibido.getMonth();
  const ultimoDia = new Date(ano, mes + 1, 0).getDate();
  const dia = Math.min(LUANNA.dia, ultimoDia);
  const data = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

  state.transactions.push({
    id: uid(),
    tipo: 'saida',
    descricao: LUANNA.descricao,
    valor,
    categoria: LUANNA.categoria,
    data,
    regra: 'luanna'
  });
  salvar().then(render);
}

// ---------- gráficos (canvas próprio, sem internet) ----------
function desenharPizza() {
  const canvas = $('graficoPizza');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const lista = transacoesDoMes().filter((t) => t.tipo === modoGrafico);
  const porCategoria = {};
  lista.forEach((t) => { porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + t.valor; });
  const itens = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]);
  const total = itens.reduce((s, [, v]) => s + v, 0);

  $('tituloPizza').textContent = (modoGrafico === 'entrada' ? 'Entradas' : 'Saídas') + ' por categoria';
  $('btnGraficoEntradas').classList.toggle('ativo', modoGrafico === 'entrada');
  $('btnGraficoSaidas').classList.toggle('ativo', modoGrafico === 'saida');

  if (!total) {
    ctx.fillStyle = '#6d6257';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sem ' + (modoGrafico === 'entrada' ? 'entradas' : 'saídas') + ' neste mês.', W / 2, H / 2);
    $('legendaPizza').innerHTML = '';
    return;
  }

  const cx = W / 2, cy = H / 2, raio = Math.min(W, H) / 2 - 14;
  let inicio = -Math.PI / 2;
  itens.forEach(([cat, valor], i) => {
    const ang = (valor / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, raio, inicio, inicio + ang);
    ctx.closePath();
    ctx.fillStyle = CORES[i % CORES.length];
    ctx.fill();
    inicio += ang;
  });
  // furo central
  ctx.beginPath();
  ctx.arc(cx, cy, raio * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.fillStyle = '#2b2620';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(BRL.format(total), cx, cy + 6);

  $('legendaPizza').innerHTML = itens.map(([cat, valor], i) =>
    `<span><i style="background:${CORES[i % CORES.length]}"></i>${escapeHtml(cat)} — ${BRL.format(valor)}</span>`).join('');
}

function desenharBarras() {
  const canvas = $('graficoBarras');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(mesExibido.getFullYear(), mesExibido.getMonth() - i, 1);
    meses.push(d);
  }
  const dados = meses.map((d) => {
    const chave = chaveMes(d);
    const lista = state.transactions.filter((t) => (t.data || '').slice(0, 7) === chave);
    return {
      rotulo: MESES[d.getMonth()].slice(0, 3) + '/' + String(d.getFullYear()).slice(2),
      entradas: lista.filter((t) => t.tipo === 'entrada').reduce((s, t) => s + t.valor, 0),
      saidas: lista.filter((t) => t.tipo === 'saida').reduce((s, t) => s + t.valor, 0)
    };
  });
  const max = Math.max(1, ...dados.map((d) => Math.max(d.entradas, d.saidas)));
  const base = H - 30, alturaMax = H - 60;
  const larguraGrupo = W / 6, larguraBarra = Math.min(34, larguraGrupo / 3);

  dados.forEach((d, i) => {
    const x = i * larguraGrupo + larguraGrupo / 2;
    const hE = (d.entradas / max) * alturaMax;
    const hS = (d.saidas / max) * alturaMax;
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(x - larguraBarra - 2, base - hE, larguraBarra, hE);
    ctx.fillStyle = '#b3261e';
    ctx.fillRect(x + 2, base - hS, larguraBarra, hS);
    ctx.fillStyle = '#6d6257';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.rotulo, x, H - 10);
  });
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(10, 8, 12, 12);
  ctx.fillStyle = '#2b2620';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Entradas', 26, 18);
  ctx.fillStyle = '#b3261e';
  ctx.fillRect(100, 8, 12, 12);
  ctx.fillStyle = '#2b2620';
  ctx.fillText('Saídas', 116, 18);
}

// ---------- eventos ----------
function preencherCategorias() {
  $('categoria').innerHTML = CATEGORIAS.map((c) => `<option value="${c}">${c}</option>`).join('');
}

$('formLancamento').addEventListener('submit', (e) => {
  e.preventDefault();
  const valor = parseValor($('valor').value);
  if (isNaN(valor) || valor <= 0) { alert('Informe um valor válido.'); return; }
  const dados = {
    tipo: $('tipo').value,
    descricao: $('descricao').value.trim(),
    valor,
    categoria: $('categoria').value,
    data: $('data').value
  };
  if (!dados.descricao || !dados.data) { alert('Preencha descrição e data.'); return; }

  if (editandoId) {
    const t = state.transactions.find((x) => x.id === editandoId);
    if (t) Object.assign(t, dados);
    editandoId = null;
    $('btnSalvar').textContent = 'Lançar';
    $('btnCancelarEdicao').hidden = true;
  } else {
    state.transactions.push({ id: uid(), ...dados });
  }
  salvar().then(() => {
    e.target.reset();
    $('tipo').value = 'saida';
    $('data').value = new Date().toISOString().slice(0, 10);
    render();
  });
});

$('listaLancamentos').addEventListener('click', (e) => {
  const btnEditar = e.target.closest('[data-editar]');
  const btnExcluir = e.target.closest('[data-excluir]');
  if (btnEditar) {
    const t = state.transactions.find((x) => x.id === btnEditar.dataset.editar);
    if (!t) return;
    editandoId = t.id;
    $('tipo').value = t.tipo;
    $('descricao').value = t.descricao;
    $('valor').value = String(t.valor).replace('.', ',');
    $('categoria').value = t.categoria;
    $('data').value = t.data;
    $('btnSalvar').textContent = 'Salvar edição';
    $('btnCancelarEdicao').hidden = false;
    $('formLancamento').scrollIntoView({ behavior: 'smooth' });
  }
  if (btnExcluir) {
    const t = state.transactions.find((x) => x.id === btnExcluir.dataset.excluir);
    if (!t) return;
    if (!confirm(`Excluir "${t.descricao}" (${BRL.format(t.valor)})?`)) return;
    state.transactions = state.transactions.filter((x) => x.id !== t.id);
    salvar().then(render);
  }
});

$('btnCancelarEdicao').addEventListener('click', () => {
  editandoId = null;
  $('formLancamento').reset();
  $('tipo').value = 'saida';
  $('data').value = new Date().toISOString().slice(0, 10);
  $('btnSalvar').textContent = 'Lançar';
  $('btnCancelarEdicao').hidden = true;
});

$('valor').addEventListener('blur', (e) => formataValorInput(e.target));
$('mesAnterior').addEventListener('click', () => { mesExibido = new Date(mesExibido.getFullYear(), mesExibido.getMonth() - 1, 1); render(); });
$('mesProximo').addEventListener('click', () => { mesExibido = new Date(mesExibido.getFullYear(), mesExibido.getMonth() + 1, 1); render(); });
$('btnGraficoEntradas').addEventListener('click', () => { modoGrafico = 'entrada'; render(); });
$('btnGraficoSaidas').addEventListener('click', () => { modoGrafico = 'saida'; render(); });
$('btnLancarLuanna').addEventListener('click', lancarLuanna);

// ---------- início ----------
preencherCategorias();
$('data').value = new Date().toISOString().slice(0, 10);
carregar().then(render);

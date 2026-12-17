/* App do funcionário */
{
const J = JB, $ = id => document.getElementById(id), app = $('app');
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const ERRO_REDE = 'Não foi possível conectar. Confira sua internet e tente de novo.';
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let S = { id: LS.get('jb-id'), est: null, resp: {}, notas: {}, edit: false, tela: 'home', fase: 'inicial' };
let instalar = null, OS = null;

/* ---------- instalação e notificações ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (S.est && S.tela === 'home') render(); });
if (J.CFG.ONESIGNAL_APP_ID) {
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  const s = document.createElement('script'); s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; s.defer = true; document.head.appendChild(s);
  OneSignalDeferred.push(async os => {
    const base = new URL('./', location.href).pathname;
    try {
      await os.init({ appId: J.CFG.ONESIGNAL_APP_ID, serviceWorkerPath: base.slice(1) + 'sw.js', serviceWorkerParam: { scope: base } });
      OS = os; if (S.id) os.login(S.id);
    } catch (e) { console.warn('OneSignal', e); }
  });
}
function permissao() { return 'Notification' in window ? Notification.permission : 'indisponivel'; }
async function ativarLembrete(btn) {
  if (!J.CFG.ONESIGNAL_APP_ID) { aviso('Na demonstração não há notificações. Na versão final, o celular recebe o lembrete todo dia.', true); return; }
  if (!OS) { aviso('Aguarde um instante e tente de novo.'); return; }
  btn.disabled = true;
  try { await OS.Notifications.requestPermission(); if (S.id) await OS.login(S.id); } catch (e) {}
  render();
  if (permissao() === 'granted') aviso('Pronto! Você vai receber um lembrete por dia.', true);
}

function cartoesApoio() {
  const pg = S.est.programa, hora = pg.hora || 17;
  let h = '';
  if (!standalone && !LS.get('jb-sem-instalar')) {
    if (iOS) h += `<div class="card verde"><h3>Coloque o app na tela do iPhone</h3><p>No <b>Safari</b>, toque em <b>Compartilhar</b> (o quadrado com a seta para cima) e depois em <b>Adicionar à Tela de Início</b>. Depois abra sempre pelo ícone.</p><button class="link" data-a="nao-instalar">Agora não</button></div>`;
    else h += `<div class="card verde"><h3>Instale o app no celular</h3><p>Fica um ícone na tela inicial e você não precisa procurar o link.</p>
      ${instalar ? '<button class="btn" data-a="instalar">Instalar o app</button>' : '<p class="nota">No Chrome, toque no menu <b>⋮</b> e depois em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>'}<button class="link" data-a="nao-instalar">Agora não</button></div>`;
  }
  if (J.CFG.ONESIGNAL_APP_ID && (pg.fase === 'antes' || pg.fase === 'durante')) { // lembrete só se o OneSignal estiver configurado
    const p = permissao();
    if (p === 'granted' && J.CFG.ONESIGNAL_APP_ID) h += `<p class="nota" style="text-align:center"><span class="pill ok">Lembrete diário ativado · ${hora}h</span></p>`;
    else if (p === 'denied' && J.CFG.ONESIGNAL_APP_ID) h += `<div class="card"><h3>Lembrete bloqueado</h3><p class="nota">As notificações deste app estão bloqueadas. Para receber o lembrete, libere nas configurações do celular.</p></div>`;
    else if (iOS && !standalone) {} // precisa instalar primeiro (cartão acima)
    else if (p !== 'indisponivel') h += `<div class="card sol"><h3>Quer um lembrete todo dia?</h3><p>O app avisa você às <b>${hora}h</b>, só nos dias em que ainda não respondeu.</p><button class="btn sun" data-a="lembrete">Ativar lembrete diário</button></div>`;
  }
  return h;
}

/* ---------- entrada ---------- */
function mascaraData(e) {
  const d = e.target.value.replace(/\D/g, '').slice(0, 8);
  e.target.value = d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
}
function dataISO(v) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.trim()); if (!m) return '';
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 ? m[3] + '-' + m[2] + '-' + m[1] : '';
}
function telaEntrada(modo = 'novo') {
  S.tela = 'entrada'; acoesTopo();
  app.innerHTML = `<div class="in">
  <section class="hero"><h1>Como você está, de verdade?<span>15 dias olhando para o seu sono, sua energia e suas emoções.</span></h1>
   <p>Leva 1 minuto por dia. No fim, você recebe um retrato de como passou esses dias.</p>
   ${modo === 'novo' ? `<div class="passos"><div><b>1</b>Cadastro rápido e Roda da Vida</div><div><b>2</b>Uma vez por dia, toque nas carinhas</div><div><b>3</b>No fim, veja o retrato dos seus dias</div></div>` : ''}
  </section>
  <form id="fe" novalidate>
   ${modo === 'novo' ? '' : '<h2>Entrar de novo</h2><p class="nota">Use o mesmo nome completo e a mesma data de nascimento do cadastro.</p>'}
   <label class="f" for="nome">Nome completo</label><input class="i" id="nome" autocomplete="name" autocapitalize="words">
   <label class="f" for="nasc">Data de nascimento</label><input class="i" id="nasc" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="bday">
   ${modo === 'novo' ? `<label class="f" for="setor">Setor onde você trabalha</label><select class="i" id="setor">${opcoesSetor()}</select>
   <label class="chk"><input type="checkbox" id="ok"><span>Participo por vontade própria. Entendo que é um exercício de autoconhecimento, não um diagnóstico. Minhas respostas individuais são vistas só pela equipe organizadora do programa, <b>nunca pela minha chefia</b>. A empresa recebe apenas resultados do grupo e por setor, <b>sem nomes</b>, e só de setores com 5 pessoas ou mais (LGPD). Posso pedir a exclusão dos meus dados quando quiser.</span></label>` : ''}
   <div class="msg" id="erro" hidden></div>
   <div style="margin-top:18px"><button class="btn" id="be">${modo === 'novo' ? 'Começar' : 'Entrar'}</button></div>
  </form>
  <p style="text-align:center;margin-top:6px"><button class="link" data-a="${modo === 'novo' ? 'tela-entrar' : 'tela-novo'}">${modo === 'novo' ? 'Já tenho cadastro' : 'Fazer cadastro'}</button></p></div>`;
  $('nasc').addEventListener('input', mascaraData);
  $('fe').addEventListener('submit', async e => {
    e.preventDefault();
    const nome = $('nome').value, nasc = dataISO($('nasc').value), b = $('be');
    if (!nasc) return erroForm('Escreva a data de nascimento assim: 25/03/1985.');
    if (modo === 'novo' && !$('setor').value) return erroForm('Escolha o seu setor.');
    ocupado(b, modo === 'novo' ? 'Cadastrando…' : 'Entrando…');
    try {
      const r = modo === 'novo' ? await J.api('cadastrar', { nome, nascimento: nasc, setor: $('setor').value, consentimento: $('ok').checked }) : await J.api('entrar', { nome, nascimento: nasc });
      if (r.erro) { livre(b); return erroForm(r.erro); }
      S.id = r.id; LS.set('jb-id', r.id); if (OS) OS.login(r.id); carregar();
    } catch (x) { livre(b); erroForm(ERRO_REDE); }
  });
  if (modo === 'novo' && !S.setores) J.api('config').then(c => { S.setores = c.setores || []; const sel = $('setor'); if (sel) { const v = sel.value; sel.innerHTML = opcoesSetor(); sel.value = v; } }).catch(() => {});
}
function opcoesSetor() {
  if (!S.setores) return '<option value="">Carregando…</option>';
  return '<option value="">Escolha…</option>' + S.setores.map(x => `<option>${J.esc(x)}</option>`).join('');
}
function erroForm(m) { const d = $('erro'); d.textContent = m; d.hidden = false; d.scrollIntoView({ block: 'center' }); }

/* ---------- carregar e decidir a tela ---------- */
async function carregar() {
  if (!S.id) return telaEntrada();
  app.innerHTML = '<div class="carr">Carregando…</div>';
  try {
    const r = await J.api('estado', { id: S.id });
    if (r.erro) { S.id = null; LS.set('jb-id', null); return telaEntrada('entrar'); }
    S.est = r; S.edit = false; S.resp = {};
    if (J.DEMO) barraDemo();
    if (!r.roda.inicial) { S.tela = 'roda'; S.fase = 'inicial'; S.notas = {}; } else if (S.tela !== 'devolutiva' && S.tela !== 'roda-ver') S.tela = 'home';
    render();
  } catch (x) { app.innerHTML = `<div class="in carr"><p>${ERRO_REDE}</p><button class="btn" data-a="recarregar">Tentar de novo</button></div>`; }
}

function info() {
  const e = S.est, pg = e.programa, hj = e.respostas.find(r => r.data === pg.hoje);
  const dia = pg.fase === 'durante' ? J.difDias(pg.inicio, pg.hoje) + 1 : 0;
  const liberada = pg.fase === 'depois' || (pg.fase === 'durante' && pg.hoje === pg.fim && !!hj);
  return { pg, hj, dia, liberada };
}

function render() {
  acoesTopo();
  if (S.tela === 'roda') return telaRoda();
  if (S.tela === 'roda-ver') return telaRodaVer();
  if (S.tela === 'devolutiva') { app.innerHTML = J.devolutiva(S.est.participante.nome, S.est.respostas, S.est.roda, S.est.programa, 'voltar'); return; }
  const e = S.est, { pg, hj, dia, liberada } = info(), nome = J.esc(J.primeiro(e.participante.nome));
  let topo = '', corpo = '';
  const dots = pg.inicio ? `<div class="dots" style="--n:${pg.dias}" aria-label="${e.respostas.length} de ${pg.dias} dias registrados">${J.datasPrograma(pg).map(d => {
    const r = e.respostas.some(x => x.data === d); return `<i class="${r ? 'feito' : d === pg.hoje ? 'hoje' : d < pg.hoje ? 'perdido' : ''}"></i>`; }).join('')}</div>` : '';
  if (pg.fase === 'sem_datas') {
    topo = `<p class="grande">Seu cadastro está feito.</p><p>As datas do programa serão anunciadas em breve.</p>`;
  } else if (pg.fase === 'antes') {
    const falta = J.difDias(pg.hoje, pg.inicio);
    topo = `<p class="grande">Começa ${falta === 1 ? 'amanhã' : 'em ' + falta + ' dias'}</p><p>${J.diaSemana(pg.inicio)}, ${J.dm(pg.inicio)} até ${J.dm(pg.fim)}</p>${dots}`;
    corpo = `<div class="card verde"><h3>Tudo pronto para começar</h3><p>A partir de ${J.dm(pg.inicio)}, entre aqui uma vez por dia, de preferência no fim do dia, e responda 8 perguntas rápidas.</p></div>`;
  } else if (pg.fase === 'depois') {
    topo = `<p class="grande">Programa concluído</p><p>${e.respostas.length} de ${pg.dias} dias registrados</p>${dots}`;
  } else {
    topo = `<p class="grande">Dia ${dia} de ${pg.dias}</p><p>${hj ? 'Check-in de hoje feito ✓' : 'Falta o check-in de hoje'} · termina em ${J.dm(pg.fim)}</p>${dots}`;
    if (!hj || S.edit) corpo = formCheckin(hj);
    else corpo = `<div class="centro">${J.face(2)}<h2 style="margin-top:10px">Seu dia está registrado</h2><p>${pg.hoje === pg.fim ? 'Este foi o último dia. Obrigado por participar!' : 'Volte amanhã, de preferência no fim do dia.'}</p></div>
      <button class="btn claro" data-a="editar">Mudar as respostas de hoje</button>`;
  }
  if (!e.participante.setor && pg.setores) corpo = `<div class="card sol"><h3>Qual é o seu setor?</h3><p>Precisamos dessa informação para os resultados por setor (sempre sem nomes).</p>
    <select class="i" id="meuSetor" aria-label="Seu setor"><option value="">Escolha…</option>${pg.setores.map(x => `<option>${J.esc(x)}</option>`).join('')}</select>
    <button class="btn sun" data-a="salvar-setor">Salvar setor</button></div>` + corpo;
  if (liberada) {
    if (!e.roda.final) corpo += `<div class="card sol"><h3>Última etapa: a Roda da Vida de novo</h3><p>Dê as notas mais uma vez para comparar com o início do programa.</p><button class="btn sun" data-a="roda-final">Fazer a Roda final</button></div>`;
    corpo += `<div class="card verde"><h3>Sua devolutiva está pronta</h3><p>Veja como foram os seus ${pg.dias} dias.</p><button class="btn" data-a="devolutiva">Ver minha devolutiva</button></div>`;
  }
  if (!(pg.fase === 'durante' && (!hj || S.edit))) {
    corpo += cartoesApoio();
    if (e.respostas.length && pg.inicio) corpo += `<h2>Sua jornada até aqui</h2>${J.grade(e.respostas, pg)}`;
    corpo += `<p style="margin-top:22px"><button class="btn claro" data-a="ver-roda">Ver minha Roda da Vida</button></p>`;
  }
  app.innerHTML = `<section class="dia-topo"><div class="in"><h1>Olá, ${nome}</h1>${topo}</div></section><div class="in" style="padding-bottom:30px">${corpo}</div>`;
}

/* ---------- check-in ---------- */
function formCheckin(hj) {
  if (S.edit && hj && !Object.keys(S.resp).length) J.TEMAS.forEach(t => S.resp[t.k] = hj[t.k]);
  const n = Object.keys(S.resp).length;
  return `<p class="nota" style="margin-top:14px">Pense no seu dia de hoje (e na noite passada, para o sono). Não existe resposta certa.</p>
  ${J.TEMAS.map((t, i) => `<section class="q ${S.resp[t.k] != null ? 'feito' : ''}" id="q-${t.k}"><small>${i + 1} de 8 · ${t.n}</small><h3>${t.q}</h3>
   <div class="ops ${S.resp[t.k] != null ? 'tem' : ''}" role="group" aria-label="${t.q}">${[2, 1, 0].map(v => `<button type="button" class="op v${v}" data-k="${t.k}" data-v="${v}" aria-pressed="${S.resp[t.k] === v}">${J.face(v)}${t.o[v]}</button>`).join('')}</div></section>`).join('')}
  <div class="fixo"><button class="btn sun" id="salvar" data-a="salvar" ${n < 8 ? 'disabled' : ''}>${n < 8 ? `Responda os 8 itens (${n}/8)` : 'Salvar meu dia'}</button>
  ${S.edit ? '<p style="text-align:center;margin:0"><button class="link" data-a="cancelar">Cancelar</button></p>' : ''}</div>`;
}
async function salvarCheckin(b) {
  ocupado(b, 'Salvando…');
  try {
    const r = await J.api('checkin', { id: S.id, valores: S.resp });
    if (r.erro) { livre(b); return aviso(r.erro); }
    const ruins = Object.values(S.resp).filter(v => v === 0).length;
    S.est = r; S.edit = false; S.resp = {}; render(); scrollTo(0, 0);
    if (ruins >= 4) { const d = document.createElement('div'); d.className = 'apoio'; d.innerHTML = '<h3>Hoje parece ter sido um dia pesado</h3><p>Obrigado por registrar com sinceridade. Se puder, converse com alguém de confiança. Em sofrimento intenso, o <b>CVV atende pelo 188</b>, de graça, 24 horas.</p>'; app.lastElementChild.prepend(d); }
  } catch (x) { livre(b); aviso(ERRO_REDE); }
}

/* ---------- roda da vida ---------- */
function telaRoda() {
  const fin = S.fase === 'final', n = Object.keys(S.notas).length;
  app.innerHTML = `<div class="in" style="padding-bottom:10px">
  <section class="hero"><h1>Roda da Vida<span>${fin ? 'Agora, no fim do programa' : 'Antes de começar'}</span></h1>
   <p>Dê uma nota de <b>0 a 10</b> para cada área da sua vida <b>hoje</b>. 0 é “muito insatisfeito” e 10 é “totalmente satisfeito”. Seja sincero(a): o objetivo é você se enxergar.</p></section>
  <div class="roda-box" style="margin-top:14px" id="rodaViva">${J.rodaSVG(S.notas, fin ? S.est.roda.inicial : null)}</div>
  ${J.AREAS.map(a => `<div class="area"><div class="t"><i style="background:${J.GRUPOS[a.g].c}"></i><h3><label for="r-${a.k}">${a.n}</label></h3><output id="o-${a.k}" class="${S.notas[a.k] == null ? 'vazio' : ''}">${S.notas[a.k] == null ? '–' : S.notas[a.k]}</output></div>
   <p>${a.q}</p><input type="range" id="r-${a.k}" data-area="${a.k}" min="0" max="10" step="1" value="${S.notas[a.k] == null ? 5 : S.notas[a.k]}"><div class="escala"><span>0 · nada satisfeito</span><span>10 · muito satisfeito</span></div></div>`).join('')}
  <div class="fixo"><button class="btn sun" id="salvarRoda" data-a="salvar-roda" ${n < 10 ? 'disabled' : ''}>${n < 10 ? `Dê nota às 10 áreas (${n}/10)` : 'Ver minha roda'}</button>
  ${fin ? '<p style="text-align:center;margin:0"><button class="link" data-a="voltar">Fazer depois</button></p>' : ''}</div></div>`;
  scrollTo(0, 0);
}
function notaMudou(el) {
  const k = el.dataset.area; S.notas[k] = +el.value;
  const o = $('o-' + k); o.textContent = el.value; o.classList.remove('vazio');
  $('rodaViva').innerHTML = J.rodaSVG(S.notas, S.fase === 'final' ? S.est.roda.inicial : null);
  const n = Object.keys(S.notas).length, b = $('salvarRoda');
  b.disabled = n < 10; b.textContent = n < 10 ? `Dê nota às 10 áreas (${n}/10)` : 'Salvar minha roda';
}
async function salvarRoda(b) {
  ocupado(b, 'Salvando…');
  try {
    const r = await J.api('roda', { id: S.id, fase: S.fase, notas: S.notas });
    if (r.erro) { livre(b); return aviso(r.erro); }
    S.est = r; S.tela = 'roda-ver'; render();
  } catch (x) { livre(b); aviso(ERRO_REDE); }
}
function telaRodaVer() {
  const ro = S.est.roda, atual = ro.final || ro.inicial, ambas = ro.final && ro.inicial;
  const ord = J.AREAS.slice().sort((a, b) => atual[b.k] - atual[a.k]);
  app.innerHTML = `<section class="dia-topo"><div class="in"><button class="voltar" data-a="voltar">← Voltar</button><h1>Sua Roda da Vida</h1><p>${ambas ? 'Cor: fim do programa · tracejado: início' : 'Como você avaliou cada área no início do programa'} · média ${String(J.mediaRoda(atual)).replace('.', ',')}</p></div></section>
  <div class="in" style="padding-bottom:30px"><div class="roda-box" style="margin-top:16px">${J.rodaSVG(atual, ambas ? ro.inicial : null)}${J.legendaRoda(ambas)}</div>
  <div class="mudancas"><div><h3>Mais satisfeito(a)</h3>${ord.slice(0, 3).map(a => `<p><b class="up">${atual[a.k]}</b> ${a.n}</p>`).join('')}</div>
  <div><h3>Pede mais atenção</h3>${ord.slice(-3).reverse().map(a => `<p><b class="down">${atual[a.k]}</b> ${a.n}</p>`).join('')}</div></div>
  <div class="dica"><h3>Uma roda equilibrada gira melhor</h3><p>Não é preciso nota 10 em tudo. Repare nas áreas mais baixas: escolha uma e pense em um passo pequeno que você possa dar nos próximos dias.</p></div>
  <button class="btn" data-a="voltar" style="margin-top:18px">Continuar</button></div>`;
  scrollTo(0, 0);
}

/* ---------- utilidades de tela ---------- */
function acoesTopo() { $('acts').innerHTML = S.id && S.tela !== 'entrada' ? '<button data-a="sair">Sair</button>' : ''; }
function ocupado(b, t) { if (b) { b.disabled = true; b.dataset.t = b.textContent; b.textContent = t; } }
function livre(b) { if (b) { b.disabled = false; b.textContent = b.dataset.t || b.textContent; } }
function aviso(m, ok) {
  const d = document.createElement('div'); d.className = 'msg' + (ok ? ' ok' : ''); d.textContent = m; d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:50;box-shadow:0 6px 24px rgba(0,0,0,.2);max-width:600px;margin:0 auto';
  document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
}

/* ---------- eventos ---------- */
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.area) notaMudou(e.target); });
document.addEventListener('click', async e => {
  const op = e.target.closest('.op');
  if (op) {
    const k = op.dataset.k, v = +op.dataset.v; S.resp[k] = v;
    const sec = $('q-' + k); sec.classList.add('feito'); sec.querySelector('.ops').classList.add('tem');
    sec.querySelectorAll('.op').forEach(b => b.setAttribute('aria-pressed', b === op));
    const n = Object.keys(S.resp).length, b = $('salvar'); b.disabled = n < 8; b.textContent = n < 8 ? `Responda os 8 itens (${n}/8)` : 'Salvar meu dia';
    const prox = J.TEMAS.find(t => S.resp[t.k] == null);
    if (prox && e.detail !== 0) setTimeout(() => $('q-' + prox.k)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 180);
    return;
  }
  const a = e.target.closest('[data-a]'); if (!a) return;
  switch (a.dataset.a) {
    case 'tela-entrar': return telaEntrada('entrar');
    case 'tela-novo': return telaEntrada('novo');
    case 'salvar': return salvarCheckin(a);
    case 'editar': S.edit = true; S.resp = {}; return render();
    case 'cancelar': S.edit = false; S.resp = {}; return render();
    case 'salvar-roda': return salvarRoda(a);
    case 'salvar-setor': {
      const v = $('meuSetor').value; if (!v) return aviso('Escolha o seu setor.');
      ocupado(a, 'Salvando…');
      try { const r = await J.api('setor', { id: S.id, setor: v }); if (r.erro) { livre(a); return aviso(r.erro); } S.est = r; render(); aviso('Setor salvo.', true); } catch (x) { livre(a); aviso(ERRO_REDE); }
      return;
    }
    case 'roda-final': S.tela = 'roda'; S.fase = 'final'; S.notas = {}; return render();
    case 'ver-roda': S.tela = 'roda-ver'; return render();
    case 'devolutiva': S.tela = 'devolutiva'; render(); return scrollTo(0, 0);
    case 'voltar': S.tela = 'home'; render(); return scrollTo(0, 0);
    case 'recarregar': return carregar();
    case 'instalar': if (instalar) { instalar.prompt(); await instalar.userChoice.catch(() => {}); instalar = null; render(); } return;
    case 'nao-instalar': LS.set('jb-sem-instalar', '1'); return render();
    case 'lembrete': return ativarLembrete(a);
    case 'sair': S.id = null; S.est = null; LS.set('jb-id', null); if (OS) OS.logout(); return telaEntrada('entrar');
    case 'demo-dia': return;
    case 'demo-preencher': J.prepararDemo().then(() => { JB_DEMO.preencherMeusDias(S.id); carregar(); }); return;
    case 'demo-apagar': J.prepararDemo().then(() => { JB_DEMO.apagarTudo(); S.id = null; LS.set('jb-id', null); barraDemo(); telaEntrada(); }); return;
  }
});

/* ---------- barra da demonstração ---------- */
function barraDemo() {
  if (!J.DEMO) return;
  J.prepararDemo().then(() => {
    const d = S.id ? JB_DEMO.dia(S.id) : 0;
    $('demo').innerHTML = `<div class="demo"><div class="in"><span>Demonstração com dados fictícios.</span>
      <label>Simular hoje como meu <select id="demoDia" aria-label="Dia simulado">${[...(d ? [] : [['0', 'faça o cadastro primeiro']]), ...Array.from({ length: 15 }, (_, i) => [String(i + 1), 'dia ' + (i + 1)]), ['16', 'depois dos 15 dias']].map(([v, t]) => `<option value="${v}" ${+v === d ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <button data-a="demo-preencher">Preencher meus dias anteriores</button>
      <a href="admin.html" style="color:#3a2600;font-weight:800">Painel do organizador →</a>
      <button data-a="demo-apagar">Recomeçar</button></div></div>`;
    $('demoDia').addEventListener('change', e => { const v = +e.target.value; if (!S.id || !v) return; JB_DEMO.definirDia(S.id, v === 16 ? 17 : v); S.tela = 'home'; carregar(); });
  });
}

barraDemo();
carregar();
}

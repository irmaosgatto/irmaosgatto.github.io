/* Painel do organizador */
{
const J = JB, $ = id => document.getElementById(id), app = $('app'), esc = J.esc;
const SS = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };
let A = { token: SS.get('jb-token'), d: null, busca: '', anon: false, atencao: false, pessoa: null };

/* ---------- login ---------- */
function telaLogin(erro = '') {
  $('abas').hidden = true; $('acts').innerHTML = '';
  app.innerHTML = `<div class="in pg"><form class="login" id="fl" novalidate>
   <h2 class="t">Entrar no painel</h2><p class="nota">Acesso só para a equipe organizadora.</p>
   <label class="f" for="usu">Usuário</label><input class="i" id="usu" autocomplete="username" ${J.DEMO ? 'value="demo"' : ''}>
   <label class="f" for="sen">Senha</label><input class="i" id="sen" type="password" autocomplete="current-password" ${J.DEMO ? 'value="demo"' : ''}>
   ${J.DEMO ? '<p class="nota" style="margin-top:8px">Demonstração: usuário <b>demo</b>, senha <b>demo</b>.</p>' : ''}
   ${erro ? `<div class="msg">${esc(erro)}</div>` : ''}
   <button class="btn" id="bl" style="margin-top:18px">Entrar</button></form></div>`;
  $('fl').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('bl'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      const r = await J.api('adminLogin', { usuario: $('usu').value, senha: $('sen').value });
      if (r.erro) return telaLogin(r.erro);
      A.token = r.token; SS.set('jb-token', r.token); carregar();
    } catch (x) { telaLogin('Não foi possível conectar ao servidor.'); }
  });
}

async function carregar() {
  if (!A.token) return telaLogin();
  app.innerHTML = '<div class="carr">Carregando dados…</div>';
  try {
    const r = await J.api('adminDados', { token: A.token });
    if (r.erro) { A.token = null; SS.set('jb-token', null); return telaLogin(r.erro === 'sessao' ? 'Sua sessão expirou. Entre de novo.' : r.erro); }
    receber(r); rota();
  } catch (x) { app.innerHTML = '<div class="carr"><p>Não foi possível conectar ao servidor.</p><button class="bt pri" data-a="recarregar">Tentar de novo</button></div>'; }
}
function receber(r) {
  const porP = {}; r.respostas.forEach(x => (porP[x.id] = porP[x.id] || []).push(x));
  Object.values(porP).forEach(a => a.sort((x, y) => x.data < y.data ? -1 : 1));
  const roda = {}; r.roda.forEach(x => (roda[x.id] = roda[x.id] || {})[x.fase] = x);
  A.d = Object.assign(r, { porP, rodaP: roda });
  $('abas').hidden = false;
  $('acts').innerHTML = '<button data-a="atualizar">Atualizar dados</button><button data-a="sair">Sair</button>';
}

/* ---------- navegação ---------- */
function rota() {
  if (!A.d) return;
  const h = location.hash.slice(1) || 'visao', t = ['visao', 'roda', 'pessoas', 'ajustes'].includes(h) ? h : 'visao';
  document.querySelectorAll('nav.abas a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + t));
  if (t === 'pessoas' && A.pessoa) return verPessoa(A.pessoa);
  ({ visao: telaVisao, roda: telaRoda, pessoas: telaPessoas, ajustes: telaAjustes })[t]();
}
addEventListener('hashchange', () => { A.pessoa = null; rota(); scrollTo(0, 0); });

function diaAtual(pg) { return pg.fase === 'durante' ? J.difDias(pg.inicio, pg.hoje) + 1 : pg.fase === 'depois' ? pg.dias : 0; }
function statusPrograma(pg) {
  if (pg.fase === 'sem_datas') return 'Datas ainda não definidas: configure em Configurações.';
  if (pg.fase === 'antes') return `Começa em ${J.dmy(pg.inicio)} (${J.diaSemana(pg.inicio)}) e termina em ${J.dmy(pg.fim)}.`;
  if (pg.fase === 'depois') return `Programa encerrado: ${J.dmy(pg.inicio)} a ${J.dmy(pg.fim)}.`;
  return `Hoje é o dia ${diaAtual(pg)} de ${pg.dias} · ${J.dmy(pg.inicio)} a ${J.dmy(pg.fim)}.`;
}
function precisaAtencao(resp) { const i = J.indice(resp); return resp.length >= 3 && i < 45; }

/* ---------- visão geral ---------- */
function telaVisao() {
  const { participantes: P, respostas: R, programa: pg, porP } = A.d, n = R.length;
  const dia = diaAtual(pg), hojeN = new Set(R.filter(r => r.data === pg.hoje).map(r => r.id)).size;
  const possiveis = P.length * Math.max(1, pg.fase === 'durante' ? dia : pg.fase === 'depois' ? pg.dias : 1);
  const adesao = P.length && dia ? Math.round(n / possiveis * 100) : 0;
  const aten = P.filter(p => precisaAtencao(porP[p.id] || [])).length;
  const st = J.TEMAS.map(t => { const c = J.contar(R, t.k); return Object.assign({}, t, { c, p: c.map(x => Math.round(x / Math.max(1, n) * 100)) }); }).sort((a, b) => b.p[0] - a.p[0]);
  const pior = st[0], melhor = st.slice().sort((a, b) => b.p[2] - a.p[2])[0];
  const titulo = n ? `${pior.n} é o ponto mais frágil do grupo: ${pior.p[0]}% dos registros foram “${pior.o[0].toLowerCase()}”` : 'Ainda não há check-ins registrados';
  const datas = pg.inicio ? J.datasPrograma(pg) : [];
  const col = datas.map(d => { const rr = R.filter(r => r.data === d); return { d, i: J.indice(rr), n: rr.length, fut: d > pg.hoje }; });
  app.innerHTML = `<div class="in pg">
  <section class="hero"><div><h1>${esc(titulo)}</h1><p class="st" style="margin-top:12px">${statusPrograma(pg)}</p>
    ${datas.length ? `<div class="prog" style="--n:${pg.dias}">${datas.map(d => `<i class="${d < pg.hoje ? 'ja' : d === pg.hoje ? 'hj' : ''}" title="${J.dm(d)}"></i>`).join('')}</div>` : ''}</div>
   <div><p style="margin:0">${n ? `Melhor tema do grupo: <b>${melhor.n}</b>, com ${melhor.p[2]}% dos registros positivos.` : 'Assim que os check-ins começarem, os gráficos aparecem aqui.'}</p>
   <p class="nota" style="margin-top:8px">Para projetar na palestra, use estes gráficos do grupo. Os dados individuais ficam só com a organização.</p></div></section>
  <div class="nums"><div><b>${P.length}</b><span>participantes cadastrados</span></div>
   <div><b>${hojeN}</b><span>responderam hoje${P.length ? ' (' + Math.round(hojeN / P.length * 100) + '%)' : ''}</span></div>
   <div><b>${adesao}%</b><span>adesão (check-ins feitos ÷ possíveis)</span></div>
   <div><b>${J.indice(R) ?? '–'}</b><span>índice de bem-estar do grupo (0 a 100)</span></div>
   <div class="sol"><b>${aten}</b><span>com muitos dias difíceis (índice abaixo de 45)</span></div></div>
  <div class="cols">
   <section class="box"><h3>Como o grupo se sentiu, por tema</h3><p class="nota">Porcentagem dos ${n} check-ins, do tema mais difícil para o mais tranquilo.</p>
    ${st.map(t => `<div class="row"><div class="t">${t.n}<small>${t.p[2]}% bem · ${t.p[1]}% mais ou menos · ${t.p[0]}% mal</small></div>${J.barra(t.c, n, 20)}</div>`).join('')}
    <div class="leg" style="justify-content:flex-start"><span><i style="background:var(--bem)"></i>Bem</span><span><i style="background:var(--med)"></i>Mais ou menos</span><span><i style="background:var(--mal)"></i>Mal</span></div></section>
   <section class="box"><h3>Bem-estar dia a dia</h3><p class="nota">Índice médio do grupo em cada dia (0 a 100). Embaixo, quantas pessoas responderam.</p>
    ${col.length ? `<div class="colunas">${col.map(c => `<div title="${J.dm(c.d)}: ${c.i ?? 'sem dados'} · ${c.n} respostas">${c.n ? `<b>${c.i}</b><i style="height:${c.i}%;background:${J.corIndice(c.i)}"></i>` : c.fut ? '<i class="vazio" style="opacity:.5"></i>' : '<b>–</b>'}<small>${J.dm(c.d)}<br>${c.n ? c.n + 'p' : ''}</small></div>`).join('')}</div>` : '<p class="nota">Defina as datas do programa em Configurações.</p>'}
   </section></div></div>`;
}

/* ---------- roda da vida do grupo ---------- */
function media(lista, k) { const v = lista.map(x => x[k]).filter(x => x >= 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }
function telaRoda() {
  const ini = A.d.roda.filter(r => r.fase === 'inicial'), fim = A.d.roda.filter(r => r.fase === 'final');
  const mi = {}, mf = {}; J.AREAS.forEach(a => { mi[a.k] = media(ini, a.k); mf[a.k] = media(fim, a.k); });
  const temFim = fim.length > 0, atual = temFim ? mf : mi;
  const ord = J.AREAS.slice().sort((a, b) => (atual[a.k] ?? 0) - (atual[b.k] ?? 0));
  app.innerHTML = `<div class="in pg"><h2 class="t">Roda da Vida do grupo</h2>
  <p class="lead">Média das notas (0 a 10). ${ini.length} pessoas fizeram a roda no início${temFim ? ` e ${fim.length} no fim. A cor mostra o fim; a linha tracejada, o início` : '. A roda final abre no último dia do programa'}.</p>
  ${ini.length ? `<div class="cols"><section class="box"><div class="roda-box">${J.rodaSVG(atual, temFim ? mi : null, 'Roda média do grupo')}${J.legendaRoda(temFim)}</div></section>
  <section class="box"><h3>Áreas que mais pedem atenção</h3><p class="nota">As três médias mais baixas${temFim ? ' no fim do programa' : ''}.</p>
   ${ord.slice(0, 3).map(a => `<div class="dica"><h3>${a.n} · média ${String(atual[a.k]).replace('.', ',')}</h3><p>${a.q}</p></div>`).join('')}
   <div class="tab-wrap" style="margin-top:16px"><table class="areas-tab"><thead><tr><th>Área</th><th>Início</th><th>Fim</th><th>Mudança</th></tr></thead><tbody>
   ${J.AREAS.map(a => { const d = mi[a.k] != null && mf[a.k] != null ? Math.round((mf[a.k] - mi[a.k]) * 10) / 10 : null;
      return `<tr><td><i style="background:${J.GRUPOS[a.g].c}"></i>${a.n}</td><td class="num">${fmt(mi[a.k])}</td><td class="num">${fmt(mf[a.k])}</td><td class="num ${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d == null ? '–' : (d > 0 ? '+' : '') + fmt(d)}</td></tr>`; }).join('')}
   </tbody></table></div></section></div>` : '<p class="nota">Ninguém fez a Roda da Vida ainda.</p>'}</div>`;
}
const fmt = v => v == null ? '–' : String(v).replace('.', ',');

/* ---------- participantes ---------- */
function telaPessoas() {
  app.innerHTML = `<div class="in pg"><h2 class="t">Participantes</h2>
  <p class="lead">Clique em “Ver devolutiva” para abrir o retrato individual. Use “Ocultar nomes” antes de projetar a tela.</p>
  <div class="ferr"><input class="i" id="busca" placeholder="Buscar por nome" value="${esc(A.busca)}" aria-label="Buscar por nome">
   <label><input type="checkbox" id="anon" ${A.anon ? 'checked' : ''}>Ocultar nomes</label>
   <label><input type="checkbox" id="aten" ${A.atencao ? 'checked' : ''}>Só quem teve muitos dias difíceis</label>
   <button class="bt" data-a="csv-resp">Baixar check-ins (CSV)</button><button class="bt" data-a="csv-roda">Baixar Roda da Vida (CSV)</button><button class="bt" data-a="csv-part">Baixar participantes (CSV)</button></div>
  <div id="tab"></div></div>`;
  tabela();
  $('busca').addEventListener('input', e => { A.busca = e.target.value; tabela(); });
  $('anon').addEventListener('change', e => { A.anon = e.target.checked; tabela(); });
  $('aten').addEventListener('change', e => { A.atencao = e.target.checked; tabela(); });
}
function idade(n) { if (!n) return '–'; const h = A.d.programa.hoje; let a = +h.slice(0, 4) - +n.slice(0, 4); if (h.slice(5) < n.slice(5)) a--; return a; }
function nomeVis(p, i) { return A.anon ? 'Participante ' + (i + 1) : p.nome; }
function tabela() {
  const { participantes: P, programa: pg, porP, rodaP } = A.d, q = J.esc(A.busca).toLowerCase();
  const lin = P.map((p, i) => ({ p, i, r: porP[p.id] || [], w: rodaP[p.id] || {} }))
    .filter(x => (!q || x.p.nome.toLowerCase().includes(A.busca.toLowerCase())) && (!A.atencao || precisaAtencao(x.r)))
    .sort((a, b) => a.p.nome.localeCompare(b.p.nome, 'pt'));
  $('tab').innerHTML = `<p class="nota">${lin.length} de ${P.length} participantes</p><div class="tab-wrap"><table><thead><tr><th>Nome</th><th>Idade</th><th>Cadastro</th><th>Check-ins</th><th>Hoje</th><th>Índice</th><th>Roda</th><th></th></tr></thead><tbody>
  ${lin.map(x => { const ind = J.indice(x.r), hj = x.r.some(r => r.data === pg.hoje);
    return `<tr><td>${esc(nomeVis(x.p, x.i))}</td><td class="num">${A.anon ? '–' : idade(x.p.nascimento)}</td><td class="num">${J.dm(x.p.criado)}</td>
    <td class="num"><span class="mini"><i style="width:${x.r.length / pg.dias * 100}%"></i></span>${x.r.length}/${pg.dias}</td>
    <td>${hj ? '<span class="pill ok">feito</span>' : pg.fase === 'durante' ? '<span class="pill">pendente</span>' : ''}</td>
    <td>${ind == null ? '–' : `<span class="ind" style="background:${J.corIndice(ind)};color:${ind >= 45 && ind < 70 ? '#3a2600' : '#fff'}">${ind}</span>`}</td>
    <td>${x.w.inicial ? '<span class="pill ok">início</span> ' : ''}${x.w.final ? '<span class="pill ok">fim</span>' : ''}</td>
    <td><div class="acoes">${x.r.length || x.w.inicial ? `<button class="bt pri" data-a="pessoa" data-id="${esc(x.p.id)}">Ver devolutiva</button>` : ''}<button class="bt perigo" data-a="excluir" data-id="${esc(x.p.id)}">Excluir</button></div></td></tr>`; }).join('')}
  </tbody></table></div>${lin.length ? '' : '<p class="nota" style="margin-top:10px">Ninguém encontrado.</p>'}`;
}
function verPessoa(id) {
  A.pessoa = id; const p = A.d.participantes.find(x => x.id === id); if (!p) { A.pessoa = null; return telaPessoas(); }
  const i = A.d.participantes.indexOf(p);
  app.innerHTML = `<div class="in pg"><div class="pessoa-wrap">${J.devolutiva(nomeVis(p, i), A.d.porP[id] || [], A.d.rodaP[id] || {}, A.d.programa, 'fechar-pessoa')}</div></div>`;
  scrollTo(0, 0);
}

/* ---------- configurações ---------- */
function urlApp() { return new URL('index.html', location.href).href; }
function telaAjustes() {
  const pg = A.d.programa;
  app.innerHTML = `<div class="in pg"><h2 class="t">Configurações</h2><p class="lead">Datas do programa, lembrete diário e link para divulgar.</p>
  <div class="cfg">
   <section class="box"><h3>Datas do programa</h3><p class="nota">O programa dura ${pg.dias} dias. Escolha o primeiro dia; o último é calculado.</p>
    <label class="f" for="ini">Primeiro dia</label><input class="i" type="date" id="ini" value="${esc(pg.inicio)}">
    <p style="margin-top:10px" id="fimTxt">${pg.inicio ? `Último dia: <b>${J.dmy(pg.fim)}</b> (${J.diaSemana(pg.fim)})` : ''}</p>
    <p class="nota">Antes do primeiro dia, as pessoas já podem se cadastrar e fazer a Roda da Vida. Depois do último dia, o check-in fecha e a devolutiva abre para todos.</p>
    <button class="bt pri" data-a="salvar-datas">Salvar datas</button></section>
   <section class="box"><h3>Lembrete diário</h3><p class="nota">Vai só para quem ativou o lembrete no celular e ainda não respondeu no dia.</p>
    <label class="f" for="hora">Horário</label><select class="i" id="hora">${Array.from({ length: 17 }, (_, i) => i + 6).map(h => `<option value="${h}" ${h === pg.hora ? 'selected' : ''}>${h}h</option>`).join('')}</select>
    <label class="f" for="msgL">Mensagem (até 140 letras)</label><input class="i" id="msgL" maxlength="140" value="${esc(pg.mensagem)}">
    <button class="bt pri" data-a="salvar-lembrete">Salvar lembrete</button>
    <hr style="border:0;border-top:1px solid var(--line);margin:20px 0 6px">
    <h3>Serviço de notificações (OneSignal)</h3>
    <p class="nota">${A.d.lembretesAtivos ? '<span class="pill ok">configurado</span> As notificações estão ligadas.' : 'Ainda não configurado. Veja o passo a passo no guia de instalação.'}</p>
    <label class="f" for="osId">App ID</label><input class="i" id="osId" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autocomplete="off">
    <label class="f" for="osKey">Chave da API REST</label><input class="i" id="osKey" type="password" placeholder="${A.d.lembretesAtivos ? 'já salva (preencha só para trocar)' : ''}" autocomplete="off">
    <div class="acoes" style="gap:10px"><button class="bt pri" data-a="salvar-onesignal">Salvar</button><button class="bt sun" data-a="lembrete-agora">Enviar lembrete agora</button></div></section>
   <section class="box"><h3>Link e QR Code para os funcionários</h3><p class="nota">Mostre o QR Code no telão da palestra ou mande o link no WhatsApp.</p>
    <code class="url" id="url">${esc(urlApp())}</code>
    <div class="qr"><div id="qr"></div><div class="acoes" style="flex-direction:column"><button class="bt" data-a="copiar">Copiar link</button><button class="bt" data-a="baixar-qr">Baixar QR Code</button></div></div></section>
  </div></div>`;
  $('ini').addEventListener('input', e => { const v = e.target.value; $('fimTxt').innerHTML = v ? `Último dia: <b>${J.dmy(J.soma(v, pg.dias - 1))}</b> (${J.diaSemana(J.soma(v, pg.dias - 1))})` : ''; });
  try { const q = qrcode(0, 'M'); q.addData(urlApp()); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { $('qr').textContent = 'QR Code indisponível.'; }
}
async function salvarCfg(b, dados, ok) {
  b.disabled = true;
  try {
    const r = await J.api('adminSalvarConfig', Object.assign({ token: A.token, siteUrl: urlApp() }, dados));
    if (r.erro) { b.disabled = false; return aviso(r.erro === 'sessao' ? 'Sessão expirada. Entre de novo.' : r.erro); }
    receber(r); rota(); aviso(ok, true);
  } catch (x) { b.disabled = false; aviso('Não foi possível conectar ao servidor.'); }
}

/* ---------- CSV ---------- */
function baixarCSV(nome, linhas) {
  const txt = '\ufeff' + linhas.map(l => l.map(v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function nomePorId() { const m = {}; A.d.participantes.forEach(p => m[p.id] = p.nome); return m; }

/* ---------- avisos e confirmação ---------- */
function aviso(m, ok) {
  const d = document.createElement('div'); d.className = 'msg' + (ok ? ' ok' : ''); d.textContent = m; d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:50;box-shadow:0 6px 24px rgba(0,0,0,.2);max-width:420px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
}
function confirmar(t, p, sim) {
  const dl = $('dlg'); $('dlgT').textContent = t; $('dlgP').textContent = p; $('dlgSim').textContent = sim;
  return new Promise(ok => {
    const fim = v => { dl.close(); $('dlgSim').onclick = $('dlgNao').onclick = null; ok(v); };
    $('dlgSim').onclick = () => fim(true); $('dlgNao').onclick = () => fim(false);
    dl.showModal();
  });
}

/* ---------- eventos ---------- */
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-a]'); if (!a) return;
  const pg = A.d && A.d.programa;
  switch (a.dataset.a) {
    case 'recarregar': return carregar();
    case 'atualizar': a.disabled = true; try { const r = await J.api('adminDados', { token: A.token }); if (r.erro) return carregar(); receber(r); rota(); aviso('Dados atualizados.', true); } catch (x) { aviso('Não foi possível conectar.'); } a.disabled = false; return;
    case 'sair': A.token = null; A.d = null; SS.set('jb-token', null); return telaLogin();
    case 'pessoa': return verPessoa(a.dataset.id);
    case 'fechar-pessoa': A.pessoa = null; return telaPessoas();
    case 'excluir': {
      const p = A.d.participantes.find(x => x.id === a.dataset.id);
      if (!await confirmar('Excluir participante?', `Todos os dados de ${p.nome} (cadastro, check-ins e Roda da Vida) serão apagados da planilha. Isso não pode ser desfeito.`, 'Excluir')) return;
      try { const r = await J.api('adminExcluir', { token: A.token, id: p.id }); if (r.erro) return aviso(r.erro); receber(r); telaPessoas(); aviso('Participante excluído.', true); } catch (x) { aviso('Não foi possível conectar.'); }
      return;
    }
    case 'salvar-datas': {
      const v = $('ini').value;
      if (v && pg.inicio && v !== pg.inicio && A.d.respostas.length && !await confirmar('Mudar as datas?', 'Já existem check-ins registrados. Os que ficarem fora do novo período não aparecem mais no mapa dos dias.', 'Mudar datas')) return;
      return salvarCfg(a, { inicio: v }, 'Datas salvas.');
    }
    case 'salvar-lembrete': return salvarCfg(a, { hora: +$('hora').value, mensagem: $('msgL').value.trim() }, 'Lembrete salvo.');
    case 'salvar-onesignal': {
      const id = $('osId').value.trim(), k = $('osKey').value.trim();
      if (!id && !k) return aviso('Preencha o App ID e a chave.');
      const d = {}; if (id) d.onesignalAppId = id; if (k) d.onesignalApiKey = k;
      return salvarCfg(a, d, 'Dados do OneSignal salvos.');
    }
    case 'lembrete-agora': {
      if (!await confirmar('Enviar lembrete agora?', 'A notificação vai para quem ativou o lembrete e ainda não respondeu hoje.', 'Enviar')) return;
      try { const r = await J.api('adminLembrete', { token: A.token }); aviso(r.erro || `Lembrete enviado para ${r.enviados} pessoas que ainda não responderam hoje.`, !r.erro); } catch (x) { aviso('Não foi possível conectar.'); }
      return;
    }
    case 'copiar': try { await navigator.clipboard.writeText(urlApp()); aviso('Link copiado.', true); } catch (x) { aviso('Selecione o link e copie manualmente.'); } return;
    case 'baixar-qr': {
      const svg = $('qr').querySelector('svg'); if (!svg) return;
      const url = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' }));
      const l = document.createElement('a'); l.href = url; l.download = 'qrcode-janeiro-branco.svg'; document.body.appendChild(l); l.click(); l.remove(); return;
    }
    case 'csv-resp': { const nm = nomePorId(); return baixarCSV('checkins.csv', [['nome', 'data', ...J.TEMAS.map(t => t.n), 'indice_do_dia'], ...A.d.respostas.slice().sort((x, y) => (nm[x.id] || '').localeCompare(nm[y.id] || '') || (x.data < y.data ? -1 : 1)).map(r => [nm[r.id], J.dmy(r.data), ...J.TEMAS.map(t => r[t.k]), J.indice([r])])]); }
    case 'csv-roda': { const nm = nomePorId(); return baixarCSV('roda-da-vida.csv', [['nome', 'fase', ...J.AREAS.map(x => x.n), 'media'], ...A.d.roda.map(r => [nm[r.id], r.fase, ...J.AREAS.map(x => r[x.k]), String(J.mediaRoda(r)).replace('.', ',')])]); }
    case 'csv-part': return baixarCSV('participantes.csv', [['nome', 'nascimento', 'cadastro', 'checkins', 'indice', 'roda_inicial', 'roda_final'], ...A.d.participantes.map(p => { const r = A.d.porP[p.id] || [], w = A.d.rodaP[p.id] || {}; return [p.nome, J.dmy(p.nascimento), J.dmy(p.criado), r.length, J.indice(r) ?? '', w.inicial ? 'sim' : 'não', w.final ? 'sim' : 'não']; })]);
  }
});

if (J.DEMO) J.prepararDemo().then(() => {
  $('demo').innerHTML = `<div class="demo"><div class="in"><span>Demonstração com dados fictícios.</span><a href="index.html" style="color:#3a2600;font-weight:800">← Ver o app do funcionário</a></div></div>`;
});
carregar();
}

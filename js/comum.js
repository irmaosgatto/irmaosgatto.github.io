/* Código compartilhado entre o app do funcionário e o painel do organizador. */
window.JB = (function () {
  var CFG = window.CONFIG || {};
  var DEMO = !CFG.API_URL;

  /* ---------- comunicação com o servidor ---------- */
  var demoPronto = null;
  function carregarScript(src) {
    return new Promise(function (ok, falha) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
  }
  function prepararDemo() {
    if (!demoPronto) demoPronto = carregarScript('demo/gas-shim.js').then(function () { return carregarScript('demo/backend.js'); })
      .then(function () { return carregarScript('demo/demo.js'); }).then(function () { window.JB_DEMO.garantir(); });
    return demoPronto;
  }
  function api(acao, dados) {
    var corpo = Object.assign({ acao: acao }, dados || {});
    if (DEMO) return prepararDemo().then(function () {
      return new Promise(function (ok) { setTimeout(function () { ok(window.GAS_DEMO.chamar(corpo)); }, 150); });
    });
    var tentativa = 0;
    function vai() {
      return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(corpo), redirect: 'follow' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch(function (e) {
          if (++tentativa >= 4) throw e;
          return new Promise(function (ok) { setTimeout(ok, 700 * tentativa * tentativa + Math.random() * 700); }).then(vai);
        });
    }
    return vai();
  }

  /* ---------- conteúdo ---------- */
  var TEMAS = [
    { k: 'sono', n: 'Sono', q: 'Como você dormiu esta noite?', o: ['Dormi mal', 'Mais ou menos', 'Dormi bem'],
      d: 'Tente dormir e acordar no mesmo horário, inclusive no fim de semana. Deixe o celular longe 30 a 60 minutos antes de deitar e pegue luz do sol logo cedo: isso ajusta o relógio do cérebro.' },
    { k: 'energia', n: 'Disposição', q: 'Como está sua disposição hoje?', o: ['Sem energia', 'Mais ou menos', 'Com energia'],
      d: 'Beba água ao longo do dia, faça refeições em horários regulares e pequenas pausas para se movimentar. Cansaço que não passa merece uma conversa com um profissional de saúde.' },
    { k: 'humor', n: 'Humor', q: 'Como está seu humor hoje?', o: ['Para baixo', 'Neutro', 'Bom'],
      d: 'No fim do dia, lembre de três coisas boas que aconteceram, mesmo pequenas. Atividades prazerosas e contato com pessoas queridas ajudam o cérebro a recuperar o equilíbrio.' },
    { k: 'calma', n: 'Tranquilidade', q: 'Você se sentiu tranquilo(a) hoje?', o: ['Ansioso(a)', 'Um pouco tenso(a)', 'Tranquilo(a)'],
      d: 'Respiração 4-6: inspire contando até 4 e solte o ar contando até 6, por 2 minutos. Expirar mais devagar acalma o sistema nervoso. Anotar as preocupações também tira peso da cabeça.' },
    { k: 'paciencia', n: 'Paciência', q: 'Como esteve sua paciência hoje?', o: ['Muito irritado(a)', 'Me irritei um pouco', 'Paciente'],
      d: 'A irritação aumenta com sono ruim, fome e sobrecarga. Antes de responder no calor do momento, faça uma pausa de alguns segundos e respire. Observe o que costuma te tirar do sério.' },
    { k: 'foco', n: 'Foco', q: 'Conseguiu se concentrar no que fazia?', o: ['Muito disperso(a)', 'Às vezes', 'Sim, focado(a)'],
      d: 'Faça uma coisa de cada vez. Trabalhe em blocos curtos com pausas e deixe o celular longe quando precisar de atenção. O foco depende muito de uma boa noite de sono.' },
    { k: 'corpo', n: 'Corpo', q: 'Como seu corpo se sentiu hoje?', o: ['Dor ou mal-estar', 'Algum desconforto', 'Bem'],
      d: 'Alongue-se durante o dia, cuide da postura e da hidratação. Dor frequente ou mal-estar que se repete precisa ser avaliado por um profissional de saúde.' },
    { k: 'conexao', n: 'Relações', q: 'Como foram suas relações hoje (família, colegas)?', o: ['Difíceis', 'Normais', 'Boas'],
      d: 'Reserve um momento para conversar de verdade com alguém de confiança. Sentir-se apoiado protege a saúde mental. Se algo está difícil, falar sobre isso já é um passo.' }
  ];
  var GRUPOS = { eu: { n: 'Eu', c: '#004d23' }, rel: { n: 'Relações', c: '#6cc04a' }, cres: { n: 'Trabalho e crescimento', c: '#fdb52f' }, sent: { n: 'Sentido', c: '#2a8f8a' } };
  var AREAS = [
    { k: 'saude', g: 'eu', n: 'Saúde física', c: 'Saúde', q: 'Seu corpo: alimentação, atividade física, exames e cuidados em dia.' },
    { k: 'emocional', g: 'eu', n: 'Equilíbrio emocional', c: 'Emoções', q: 'Como você lida com o estresse, as preocupações e os sentimentos.' },
    { k: 'lazer', g: 'eu', n: 'Descanso e lazer', c: 'Lazer', q: 'Tempo para descansar, se divertir e fazer o que gosta.' },
    { k: 'familia', g: 'rel', n: 'Família', c: 'Família', q: 'A convivência e o apoio em casa e com a família.' },
    { k: 'social', g: 'rel', n: 'Amizades', c: 'Amigos', q: 'Amigos, comunidade e bons momentos com outras pessoas.' },
    { k: 'afetiva', g: 'rel', n: 'Vida afetiva', c: 'Afetiva', q: 'Seu relacionamento amoroso, ou como você se sente nessa área.' },
    { k: 'trabalho', g: 'cres', n: 'Trabalho', c: 'Trabalho', q: 'Satisfação, reconhecimento e clima no trabalho.' },
    { k: 'financas', g: 'cres', n: 'Finanças', c: 'Finanças', q: 'Tranquilidade com contas, dívidas e planos para o futuro.' },
    { k: 'aprendizado', g: 'cres', n: 'Aprendizado', c: 'Aprender', q: 'Aprender coisas novas, estudar, crescer como pessoa.' },
    { k: 'proposito', g: 'sent', n: 'Propósito e fé', c: 'Propósito', q: 'Sentido na vida, espiritualidade e valores, cada um do seu jeito.' }
  ];
  var CORES = ['var(--mal)', 'var(--med)', 'var(--bem)'];

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function soma(s, n) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }
  function difDias(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function dm(s) { if (!s) return ''; var p = s.split('-'); return p[2] + '/' + p[1]; }
  function dmy(s) { if (!s) return ''; var p = s.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  var SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  function diaSemana(s) { return SEMANA[new Date(Date.parse(s)).getUTCDay()]; }
  function primeiro(n) { return String(n || '').trim().split(/\s+/)[0]; }
  function indice(resp) { var s = 0, n = 0; resp.forEach(function (r) { TEMAS.forEach(function (t) { if (r[t.k] >= 0) { s += r[t.k]; n++; } }); }); return n ? Math.round(s / n / 2 * 100) : null; }
  function contar(resp, k) { var c = [0, 0, 0]; resp.forEach(function (r) { if (r[k] >= 0) c[r[k]]++; }); return c; }
  function corIndice(i) { return i >= 70 ? 'var(--bem)' : i >= 45 ? 'var(--med)' : 'var(--mal)'; }
  function datasPrograma(pg) { var a = []; for (var i = 0; i < pg.dias; i++) a.push(soma(pg.inicio, i)); return a; }
  function mediaRoda(r) { if (!r) return null; var s = 0; AREAS.forEach(function (a) { s += r[a.k]; }); return Math.round(s / AREAS.length * 10) / 10; }

  /* ---------- desenhos ---------- */
  function face(v) {
    var fill = ['#e05a47', '#fdb52f', '#3c9a3c'][v];
    var boca = ['M15 33 Q24 25 33 33', 'M15 31 L33 31', 'M14 28 Q24 38 34 28'][v];
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="' + fill + '"/><circle cx="17" cy="19" r="3" fill="#13261a"/><circle cx="31" cy="19" r="3" fill="#13261a"/><path d="' + boca + '" stroke="#13261a" stroke-width="3.2" fill="none" stroke-linecap="round"/></svg>';
  }

  function ponto(a, r) { return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }
  function f1(n) { return Math.round(n * 10) / 10; }
  /* Roda da Vida: notas = {area: 0..10}; antes = roda anterior (contorno tracejado), opcional */
  function rodaSVG(notas, antes, rotulo) {
    var R = 140, n = AREAS.length, passo = 2 * Math.PI / n, ini = -Math.PI / 2, s = '';
    AREAS.forEach(function (a, i) {
      var a0 = ini + i * passo, a1 = a0 + passo, cor = GRUPOS[a.g].c;
      var p0 = ponto(a0, R), p1 = ponto(a1, R);
      s += '<path d="M200 200L' + f1(p0[0]) + ' ' + f1(p0[1]) + 'A' + R + ' ' + R + ' 0 0 1 ' + f1(p1[0]) + ' ' + f1(p1[1]) + 'Z" fill="' + cor + '" fill-opacity=".1"/>';
      var v = notas && notas[a.k] != null ? notas[a.k] : null;
      if (v) { var r = R * v / 10, q0 = ponto(a0, r), q1 = ponto(a1, r);
        s += '<path d="M200 200L' + f1(q0[0]) + ' ' + f1(q0[1]) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(q1[0]) + ' ' + f1(q1[1]) + 'Z" fill="' + cor + '" stroke="#fff" stroke-width="1.5"/>'; }
      var am = a0 + passo / 2, pl = ponto(am, R + 26), cos = Math.cos(am);
      var anc = Math.abs(cos) < 0.3 ? 'middle' : cos > 0 ? 'start' : 'end';
      s += '<text x="' + f1(pl[0]) + '" y="' + f1(pl[1] + 4) + '" text-anchor="' + anc + '" class="rl">' + a.c + (v != null ? ' <tspan class="rv">' + String(v).replace('.', ',') + '</tspan>' : '') + '</text>';
    });
    for (var k = 2; k <= 10; k += 2) s += '<circle cx="200" cy="200" r="' + (R * k / 10) + '" fill="none" stroke="currentColor" stroke-opacity="' + (k === 10 ? .35 : .13) + '"/>';
    for (var i = 0; i < n; i++) { var p = ponto(ini + i * passo, R); s += '<line x1="200" y1="200" x2="' + f1(p[0]) + '" y2="' + f1(p[1]) + '" stroke="currentColor" stroke-opacity=".13"/>'; }
    if (antes) {
      var d = '';
      AREAS.forEach(function (a, i) {
        var r = R * (antes[a.k] || 0) / 10, a0 = ini + i * passo, a1 = a0 + passo, q0 = ponto(a0, r), q1 = ponto(a1, r);
        d += (i ? 'L' : 'M') + f1(q0[0]) + ' ' + f1(q0[1]) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(q1[0]) + ' ' + f1(q1[1]);
      });
      s += '<path d="' + d + 'Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="6 5" stroke-linejoin="round"/>';
    }
    return '<svg class="roda" viewBox="-70 -10 540 420" role="img" aria-label="' + esc(rotulo || 'Roda da Vida') + '">' + s + '</svg>';
  }
  function legendaRoda(comAntes) {
    return '<div class="leg">' + Object.keys(GRUPOS).map(function (g) { return '<span><i style="background:' + GRUPOS[g].c + '"></i>' + GRUPOS[g].n + '</span>'; }).join('') +
      (comAntes ? '<span><i class="tracejado"></i>Início do programa</span>' : '') + '</div>';
  }

  /* mapa: linhas = temas, colunas = dias do programa */
  function grade(resp, pg) {
    var por = {}; resp.forEach(function (r) { por[r.data] = r; });
    var datas = datasPrograma(pg);
    var h = '<div class="grade" style="--n:' + datas.length + '" role="img" aria-label="Mapa dos dias do programa"><span></span>' +
      datas.map(function (d, i) { return '<em title="' + dm(d) + '">' + (i + 1) + '</em>'; }).join('');
    TEMAS.forEach(function (t) {
      h += '<span>' + t.n + '</span>' + datas.map(function (d) { var r = por[d];
        return '<i class="' + (r ? 'c' + r[t.k] : d > pg.hoje ? 'fut' : '') + '" title="' + dm(d) + (r ? ': ' + t.o[r[t.k]] : d > pg.hoje ? '' : ': sem registro') + '"></i>'; }).join('');
    });
    return h + '</div><div class="leg"><span><i style="background:var(--bem)"></i>Bem</span><span><i style="background:var(--med)"></i>Mais ou menos</span><span><i style="background:var(--mal)"></i>Mal</span><span><i style="background:var(--vazio)"></i>Sem registro</span></div>';
  }

  function barra(c, total, alto) {
    return '<div class="bar"' + (alto ? ' style="height:' + alto + 'px"' : '') + '>' + [2, 1, 0].map(function (v) { return '<i style="width:' + (c[v] / Math.max(1, total) * 100) + '%;background:' + CORES[v] + '"></i>'; }).join('') + '</div>';
  }

  /* devolutiva individual (usada no app e no painel) */
  function devolutiva(nome, resp, roda, pg, voltar) {
    var n = resp.length, ind = indice(resp);
    var st = TEMAS.map(function (t) { var c = contar(resp, t.k); return Object.assign({}, t, { c: c, m: (c[1] + 2 * c[2]) / Math.max(1, n) }); });
    var ord = st.slice().sort(function (a, b) { return b.m - a.m; });
    var fortes = ord.slice(0, 2).filter(function (t) { return t.c[2] > 0; });
    var aten = ord.slice(-3).reverse().filter(function (t) { return t.m < 1.5 && t.c[0] + t.c[1] > 0; });
    var malEmo = contar(resp, 'humor')[0] + contar(resp, 'calma')[0];
    var forte = n > 0 && (ind < 45 || malEmo >= n * 0.6);
    var frase = !n ? 'Ainda não há check-ins registrados.' : ind >= 70 ? 'Você viveu mais dias bons do que difíceis. Continue cuidando do que está funcionando.' : ind >= 45 ? 'Seus dias foram uma mistura. Os pontos de atenção mostram onde pequenas mudanças podem fazer diferença.' : 'Foram dias pesados. Olhar para isso com honestidade já é um ato de cuidado, e você não precisa lidar com tudo sozinho(a).';
    var ri = roda && roda.inicial, rf = roda && roda.final, rodaAtual = rf || ri;
    var h = '<section class="dev-topo"><div class="in">' + (voltar ? '<button class="voltar" data-a="' + voltar + '">← Voltar</button>' : '') +
      '<p class="sob">Devolutiva · ' + n + ' de ' + pg.dias + ' dias registrados</p><h1>' + esc(primeiro(nome)) + ', seus ' + pg.dias + ' dias em um retrato</h1>' +
      '<div class="indice"><b>' + (ind == null ? '–' : ind) + '</b><span>índice de bem-estar<br>de 0 a 100</span></div><p>' + frase + '</p></div></section><div class="in dev">';
    h += '<h2>Seus dias, tema por tema</h2>' + grade(resp, pg);
    h += '<div class="temas">' + st.map(function (t) { return '<div class="row"><div class="t">' + t.n + '<small>' + t.c[2] + ' bem · ' + t.c[1] + ' mais ou menos · ' + t.c[0] + ' mal</small></div>' + barra(t.c, n) + '</div>'; }).join('') + '</div>';
    if (fortes.length) h += '<h2>Seus pontos fortes</h2>' + fortes.map(function (t) { return '<div class="dica forte"><h3>' + t.n + '</h3><p>Em ' + t.c[2] + ' de ' + n + ' dias você marcou “' + t.o[2].toLowerCase() + '”. Isso é um recurso seu: proteja o que está ajudando.</p></div>'; }).join('');
    if (aten.length) h += '<h2>Onde vale cuidar mais</h2>' + aten.map(function (t) { return '<div class="dica"><h3>' + t.n + ' · ' + t.c[0] + (t.c[0] === 1 ? ' dia difícil' : ' dias difíceis') + '</h3><p>' + t.d + '</p></div>'; }).join('');
    if (rodaAtual) {
      h += '<h2>Sua Roda da Vida</h2><p class="nota">' + (ri && rf ? 'A cor mostra a roda do fim do programa. A linha tracejada, a do início.' : 'Notas de 0 a 10 que você deu no início do programa.') + '</p>' +
        '<div class="roda-box">' + rodaSVG(rodaAtual, ri && rf ? ri : null) + legendaRoda(ri && rf) + '</div>';
      if (ri && rf) {
        var mud = AREAS.map(function (a) { return { a: a, d: rf[a.k] - ri[a.k] }; }).sort(function (x, y) { return y.d - x.d; });
        var subiu = mud.filter(function (m) { return m.d > 0; }).slice(0, 3), caiu = mud.filter(function (m) { return m.d < 0; }).reverse().slice(0, 3);
        h += '<div class="mudancas">' +
          (subiu.length ? '<div><h3>Melhorou</h3>' + subiu.map(function (m) { return '<p><b class="up">+' + m.d + '</b> ' + m.a.n + ' <small>(' + ri[m.a.k] + ' → ' + rf[m.a.k] + ')</small></p>'; }).join('') + '</div>' : '') +
          (caiu.length ? '<div><h3>Caiu</h3>' + caiu.map(function (m) { return '<p><b class="down">' + m.d + '</b> ' + m.a.n + ' <small>(' + ri[m.a.k] + ' → ' + rf[m.a.k] + ')</small></p>'; }).join('') + '</div>' : '') + '</div>';
      }
      var baixas = AREAS.slice().sort(function (x, y) { return rodaAtual[x.k] - rodaAtual[y.k]; }).slice(0, 2);
      h += '<div class="dica"><h3>Um passo de cada vez</h3><p>Suas notas mais baixas hoje: <b>' + baixas.map(function (a) { return a.n + ' (' + rodaAtual[a.k] + ')'; }).join('</b> e <b>') + '</b>. Escolha só uma delas e pense em uma atitude pequena e possível para esta semana.</p></div>';
    }
    h += '<div class="apoio' + (forte ? ' alerta' : '') + '"><h3>' + (forte ? 'Você não precisa passar por isso sozinho(a)' : 'Cuidar da mente é rotina') + '</h3><p>' +
      (forte ? 'Seus registros mostram muitos dias difíceis. Converse com alguém de confiança, com o RH ou procure um profissional de saúde (a UBS do seu bairro atende de graça). ' : 'Se em algum momento as coisas pesarem, procure alguém de confiança, o RH ou um profissional de saúde. ') +
      'Em sofrimento intenso, ligue para o <b>CVV: 188</b> (gratuito, 24 horas) ou acesse cvv.org.br.</p></div>' +
      '<p class="nota">Este retrato é um exercício de autoconhecimento feito a partir das suas próprias respostas. Ele não é um diagnóstico.</p></div>';
    return h;
  }

  return {
    CFG: CFG, DEMO: DEMO, api: api, prepararDemo: prepararDemo, TEMAS: TEMAS, AREAS: AREAS, GRUPOS: GRUPOS, CORES: CORES,
    esc: esc, soma: soma, difDias: difDias, dm: dm, dmy: dmy, diaSemana: diaSemana, primeiro: primeiro, indice: indice, contar: contar,
    corIndice: corIndice, datasPrograma: datasPrograma, mediaRoda: mediaRoda, face: face, rodaSVG: rodaSVG, legendaRoda: legendaRoda,
    grade: grade, barra: barra, devolutiva: devolutiva
  };
})();

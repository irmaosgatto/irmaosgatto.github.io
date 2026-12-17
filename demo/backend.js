/* GERADO AUTOMATICAMENTE a partir de apps-script/Code.gs (demonstração). Não edite. */
/**
 * Janeiro Branco · Irmãos Gatto Agro
 * Backend do app (Google Apps Script). Os dados ficam na planilha onde este script está.
 *
 * ANTES DE IMPLANTAR: troque o usuário e a senha do painel abaixo.
 */
var ADMIN_USUARIO = 'demo';
var ADMIN_SENHA = 'demo';

var FUSO = 'America/Sao_Paulo';
var DIAS_PROGRAMA = 15; // cada pessoa tem 15 dias, contados a partir do dia do próprio cadastro
var TEMAS = ['sono', 'energia', 'humor', 'calma', 'paciencia', 'foco', 'corpo', 'conexao'];
var AREAS = ['saude', 'emocional', 'lazer', 'familia', 'social', 'afetiva', 'trabalho', 'financas', 'aprendizado', 'proposito'];
var CAB_P = ['id', 'nome', 'nome_chave', 'nascimento', 'criado_em', 'consentimento', 'setor'];
// Setores iniciais. Depois dá para mudar a lista pelo painel (Configurações).
var SETORES_PADRAO = ['Escritório LEM', 'Escritório Barreiras', 'Sudotex', 'Liberdade', "El'dourado", 'Placas', 'Vale do Ouro', 'São Marcos'];
var CAB_R = ['participante_id', 'data'].concat(TEMAS).concat(['registrado_em']);
var CAB_W = ['participante_id', 'fase'].concat(AREAS).concat(['registrado_em']);

/* ================= entrada HTTP ================= */

function doGet() {
  return json_({ ok: true, app: 'janeiro-branco', hoje: hoje_() });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return json_({ erro: 'Pedido inválido.' }); }
  var acoes = {
    config: apiConfig_, cadastrar: apiCadastrar_, entrar: apiEntrar_, estado: apiEstado_,
    checkin: apiCheckin_, roda: apiRoda_, setor: apiSetor_,
    adminLogin: apiAdminLogin_, adminDados: apiAdminDados_, adminSalvarConfig: apiAdminSalvarConfig_,
    adminExcluir: apiAdminExcluir_, adminLembrete: apiAdminLembrete_
  };
  var f = acoes[req && req.acao];
  if (!f) return json_({ erro: 'Ação desconhecida.' });
  try { return json_(f(req)); }
  catch (x) { console.error(x); return json_({ erro: 'Erro no servidor. Tente de novo em instantes.' }); }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ================= utilidades ================= */

function props_() { return PropertiesService.getScriptProperties(); }
function aba_(nome, cab) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 2000, cab.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function linhas_(sh) { var v = sh.getDataRange().getValues(); v.shift(); return v; }
function hoje_() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); }
function horaAgora_() { return Number(Utilities.formatDate(new Date(), FUSO, 'H')); }
function carimbo_() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd HH:mm:ss'); }
function normData_(v) {
  return (v instanceof Date) ? Utilities.formatDate(v, FUSO, 'yyyy-MM-dd') : String(v).slice(0, 10);
}
function somaDias_(s, n) {
  var p = s.split('-');
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return d.toISOString().slice(0, 10);
}
function chaveNome_(n) {
  return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function trava_() { var l = LockService.getScriptLock(); l.waitLock(30000); return l; }

/**
 * Dados gerais do programa. Com um participante (linha da planilha), inclui a janela dele:
 * início = dia do cadastro, fim = 14 dias depois, fase = 'durante' ou 'depois'.
 */
function programa_(part) {
  var p = props_(), hoje = hoje_(), ate = p.getProperty('CADASTRO_ATE') || '';
  var pg = {
    dias: DIAS_PROGRAMA, hoje: hoje,
    cadastroAte: ate, cadastroAberto: !ate || hoje <= ate,
    hora: Number(p.getProperty('HORA_LEMBRETE') || 17),
    mensagem: p.getProperty('MSG_LEMBRETE') || 'Já fez seu check-in de hoje? Leva só 1 minuto. 💚',
    setores: setores_()
  };
  if (part) {
    pg.inicio = normData_(part[4]);
    pg.fim = somaDias_(pg.inicio, DIAS_PROGRAMA - 1);
    pg.fase = hoje < pg.inicio ? 'antes' : hoje > pg.fim ? 'depois' : 'durante';
  }
  return pg;
}

function setores_() {
  try { var s = JSON.parse(props_().getProperty('SETORES') || 'null'); if (s && s.length) return s; } catch (x) {}
  return SETORES_PADRAO;
}

function participante_(id) {
  return linhas_(aba_('Participantes', CAB_P)).filter(function (r) { return r[0] === id; })[0];
}
function respostaDe_(r) {
  var o = { id: r[0], data: normData_(r[1]) };
  TEMAS.forEach(function (t, i) { o[t] = Number(r[2 + i]); });
  return o;
}
function rodaDe_(r) {
  var o = { id: r[0], fase: String(r[1]) };
  AREAS.forEach(function (a, i) { o[a] = Number(r[2 + i]); });
  return o;
}

/** Rode UMA vez pelo editor (Executar ▶) para criar as abas, o lembrete diário e autorizar o script. */
function configurar() {
  [['Participantes', CAB_P], ['Respostas', CAB_R], ['Roda', CAB_W]].forEach(function (a) {
    aba_(a[0], a[1]).getRange(1, 1, 1, a[1].length).setValues([a[1]]).setFontWeight('bold'); // garante o cabeçalho atualizado
  });
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'lembreteDiario') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('lembreteDiario').timeBased().everyHours(1).create();
}

/* ================= API do app ================= */

function apiConfig_() { return programa_(); }

function apiCadastrar_(q) {
  var nome = String(q.nome || '').trim().replace(/\s+/g, ' ').slice(0, 90);
  var chave = chaveNome_(nome);
  var nasc = String(q.nascimento || '').slice(0, 10);
  if (chave.split(' ').length < 2) return { erro: 'Escreva seu nome completo (nome e sobrenome).' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nasc) || nasc < '1930-01-01' || nasc > '2012-12-31') return { erro: 'Confira a data de nascimento.' };
  var setor = String(q.setor || '').trim();
  if (setores_().indexOf(setor) < 0) return { erro: 'Escolha o seu setor na lista.' };
  if (!q.consentimento) return { erro: 'Para participar, é preciso aceitar o termo.' };
  var l = trava_();
  try {
    var sh = aba_('Participantes', CAB_P);
    var ja = linhas_(sh).filter(function (r) { return r[2] === chave && normData_(r[3]) === nasc; })[0];
    if (ja) return { id: ja[0], nome: ja[1], jaExistia: true };
    if (!programa_().cadastroAberto) return { erro: 'As inscrições para o programa já foram encerradas.' };
    var id = Utilities.getUuid();
    sh.appendRow([id, nome, chave, nasc, carimbo_(), 'sim', setor]);
    return { id: id, nome: nome };
  } finally { l.releaseLock(); }
}

function apiEntrar_(q) {
  var chave = chaveNome_(q.nome), nasc = String(q.nascimento || '').slice(0, 10);
  var p = linhas_(aba_('Participantes', CAB_P)).filter(function (r) { return r[2] === chave && normData_(r[3]) === nasc; })[0];
  if (!p) { Utilities.sleep(800); return { erro: 'Não encontramos esse cadastro. Escreva o nome completo como no cadastro e confira a data.' }; }
  return { id: p[0], nome: p[1] };
}

function apiEstado_(q) {
  var p = participante_(q.id);
  if (!p) return { erro: 'nao_encontrado' };
  var resp = linhas_(aba_('Respostas', CAB_R)).filter(function (r) { return r[0] === q.id; })
    .map(respostaDe_).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  var roda = {};
  linhas_(aba_('Roda', CAB_W)).forEach(function (r) { if (r[0] === q.id) roda[r[1]] = rodaDe_(r); });
  return { participante: { id: p[0], nome: p[1], setor: p[6] || '' }, respostas: resp, roda: roda, programa: programa_(p) };
}

/** Para quem se cadastrou sem setor (ou cujo setor mudou de nome). */
function apiSetor_(q) {
  if (setores_().indexOf(String(q.setor || '')) < 0) return { erro: 'Escolha o seu setor na lista.' };
  var l = trava_();
  try {
    var sh = aba_('Participantes', CAB_P), v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) if (v[i][0] === q.id) { sh.getRange(i + 1, 7, 1, 1).setValues([[q.setor]]); break; }
  } finally { l.releaseLock(); }
  return apiEstado_(q);
}

function apiCheckin_(q) {
  var part = participante_(q.id);
  if (!part) return { erro: 'Cadastro não encontrado.' };
  var pg = programa_(part);
  if (pg.fase === 'antes') return { erro: 'Seu programa começa em ' + pg.inicio.split('-').reverse().join('/') + '.' };
  if (pg.fase === 'depois') return { erro: 'Seus ' + DIAS_PROGRAMA + ' dias já terminaram.' };
  var v = q.valores || {};
  var vals = TEMAS.map(function (t) { return Number(v[t]); });
  if (vals.some(function (x) { return [0, 1, 2].indexOf(x) < 0; })) return { erro: 'Responda todos os itens.' };
  var l = trava_();
  try {
    var sh = aba_('Respostas', CAB_R), dados = sh.getDataRange().getValues(), linha = -1;
    for (var i = 1; i < dados.length; i++) if (dados[i][0] === q.id && normData_(dados[i][1]) === pg.hoje) { linha = i + 1; break; }
    var reg = [q.id, pg.hoje].concat(vals).concat([carimbo_()]);
    if (linha > 0) sh.getRange(linha, 1, 1, reg.length).setValues([reg]); else sh.appendRow(reg);
  } finally { l.releaseLock(); }
  return apiEstado_(q);
}

function apiRoda_(q) {
  var part = participante_(q.id);
  if (!part) return { erro: 'Cadastro não encontrado.' };
  var fase = q.fase === 'final' ? 'final' : 'inicial';
  var pg = programa_(part);
  if (fase === 'final' && pg.fase !== 'depois' && pg.hoje !== pg.fim) return { erro: 'A Roda final abre no seu último dia do programa.' };
  var n = q.notas || {};
  var vals = AREAS.map(function (a) { return Number(n[a]); });
  if (vals.some(function (x) { return !(x >= 0 && x <= 10) || Math.round(x) !== x; })) return { erro: 'Dê uma nota de 0 a 10 para cada área.' };
  var l = trava_();
  try {
    var sh = aba_('Roda', CAB_W), dados = sh.getDataRange().getValues(), linha = -1;
    for (var i = 1; i < dados.length; i++) if (dados[i][0] === q.id && dados[i][1] === fase) { linha = i + 1; break; }
    var reg = [q.id, fase].concat(vals).concat([carimbo_()]);
    if (linha > 0) sh.getRange(linha, 1, 1, reg.length).setValues([reg]); else sh.appendRow(reg);
  } finally { l.releaseLock(); }
  return apiEstado_(q);
}

/* ================= API do painel ================= */

function tokenOk_(t) { return !!t && CacheService.getScriptCache().get('adm_' + t) === '1'; }

function apiAdminLogin_(q) {
  if (String(q.usuario || '').trim().toLowerCase() !== ADMIN_USUARIO.toLowerCase() || q.senha !== ADMIN_SENHA) {
    Utilities.sleep(1500); return { erro: 'Usuário ou senha incorretos.' };
  }
  var t = Utilities.getUuid();
  CacheService.getScriptCache().put('adm_' + t, '1', 21600); // 6 horas
  return { token: t };
}

function apiAdminDados_(q) {
  if (!tokenOk_(q.token)) return { erro: 'sessao' };
  return {
    programa: programa_(),
    lembretesAtivos: !!(props_().getProperty('ONESIGNAL_APP_ID') && props_().getProperty('ONESIGNAL_API_KEY')),
    participantes: linhas_(aba_('Participantes', CAB_P)).map(function (r) {
      return { id: r[0], nome: r[1], nascimento: normData_(r[3]), criado: normData_(r[4]), setor: r[6] || '' };
    }),
    respostas: linhas_(aba_('Respostas', CAB_R)).map(respostaDe_),
    roda: linhas_(aba_('Roda', CAB_W)).map(rodaDe_)
  };
}

function apiAdminSalvarConfig_(q) {
  if (!tokenOk_(q.token)) return { erro: 'sessao' };
  var p = props_();
  if (q.cadastroAte !== undefined) {
    if (q.cadastroAte && !/^\d{4}-\d{2}-\d{2}$/.test(q.cadastroAte)) return { erro: 'Data inválida.' };
    p.setProperty('CADASTRO_ATE', q.cadastroAte || '');
  }
  if (q.hora !== undefined) {
    var h = Number(q.hora); if (!(h >= 6 && h <= 22)) return { erro: 'Horário entre 6h e 22h.' };
    p.setProperty('HORA_LEMBRETE', String(h));
  }
  if (q.mensagem) p.setProperty('MSG_LEMBRETE', String(q.mensagem).slice(0, 140));
  if (q.siteUrl && /^https:\/\//.test(q.siteUrl)) p.setProperty('SITE_URL', q.siteUrl);
  if (q.setores) {
    var lista = [];
    (q.setores || []).forEach(function (x) { x = String(x || '').trim().slice(0, 40); if (x && lista.indexOf(x) < 0) lista.push(x); });
    if (!lista.length) return { erro: 'Informe pelo menos um setor.' };
    p.setProperty('SETORES', JSON.stringify(lista.slice(0, 40)));
  }
  if (q.onesignalAppId !== undefined) p.setProperty('ONESIGNAL_APP_ID', String(q.onesignalAppId).trim());
  if (q.onesignalApiKey) p.setProperty('ONESIGNAL_API_KEY', String(q.onesignalApiKey).trim());
  return apiAdminDados_(q);
}

function apiAdminExcluir_(q) {
  if (!tokenOk_(q.token)) return { erro: 'sessao' };
  var l = trava_();
  try {
    [['Participantes', CAB_P], ['Respostas', CAB_R], ['Roda', CAB_W]].forEach(function (a) {
      var sh = aba_(a[0], a[1]), v = sh.getDataRange().getValues();
      for (var i = v.length - 1; i >= 1; i--) if (v[i][0] === q.id) sh.deleteRow(i + 1);
    });
  } finally { l.releaseLock(); }
  return apiAdminDados_(q);
}

function apiAdminLembrete_(q) {
  if (!tokenOk_(q.token)) return { erro: 'sessao' };
  return enviarLembrete_(true);
}

/* ================= lembrete diário (OneSignal) ================= */

/** Chamado de hora em hora pelo acionador criado em configurar(). */
function lembreteDiario() {
  var p = props_();
  if (!p.getProperty('ONESIGNAL_APP_ID') || horaAgora_() !== programa_().hora) return;
  enviarLembrete_(false);
}

function enviarLembrete_(manual) {
  var p = props_(), appId = p.getProperty('ONESIGNAL_APP_ID'), key = p.getProperty('ONESIGNAL_API_KEY');
  if (!appId || !key) return { erro: 'Lembretes não configurados: preencha os dados do OneSignal em Configurações.' };
  var pg = programa_();
  var feitos = {};
  linhas_(aba_('Respostas', CAB_R)).forEach(function (r) { if (normData_(r[1]) === pg.hoje) feitos[r[0]] = 1; });
  var pend = linhas_(aba_('Participantes', CAB_P))
    .filter(function (r) { return programa_(r).fase === 'durante' && !feitos[r[0]]; }) // só quem está nos seus 15 dias
    .map(function (r) { return r[0]; });
  var enviados = 0;
  for (var i = 0; i < pend.length; i += 2000) {
    var lote = pend.slice(i, i + 2000);
    var corpo = {
      app_id: appId, target_channel: 'push',
      include_aliases: { external_id: lote },
      headings: { en: 'Janeiro Branco', pt: 'Janeiro Branco' },
      contents: { en: pg.mensagem, pt: pg.mensagem }
    };
    if (p.getProperty('SITE_URL')) corpo.url = p.getProperty('SITE_URL');
    var r = UrlFetchApp.fetch('https://api.onesignal.com/notifications', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Key ' + key }, payload: JSON.stringify(corpo)
    });
    if (r.getResponseCode() >= 300) return { erro: 'OneSignal respondeu: ' + r.getContentText().slice(0, 200) };
    enviados += lote.length;
  }
  return { ok: true, pendentes: pend.length, enviados: enviados, manual: manual };
}

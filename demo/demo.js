/* Dados fictícios da demonstração. Não é usado na versão real. */
(function (G) {
  function hojeISO() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); }
  function soma(s, n) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }
  var NOMES = 'Ana Paula Souza,Bruno Henrique Lima,Carla Dias,Diego Alves,Elaine Rocha,Fábio Nunes,Gisele Prado,Hugo Teixeira,Ivone Melo,João Pedro Silva,Karina Lopes,Luiz Carlos Moura,Marta Ribeiro,Nelson Costa,Olívia Ramos,Paulo Mendes,Queila Barros,Rafael Pinto,Sandra Moura,Tiago Freitas,Úrsula Campos,Vanderlei Reis,Wesley Araújo,Yara Fontes,José Martins,Adriana Gomes,Benedito Cruz,Cíntia Vaz,Douglas Farias,Edna Paiva,Flávio Brito,Graça Leite,Hélio Sampaio,Isabela Queiroz,Jair Monteiro,Kátia Rezende,Leandro Matos,Márcia Duarte,Nilton Sales,Odete Assis,Pedro Henrique Gatti,Raquel Torres,Sérgio Neves,Tânia Bastos,Valdir Coelho,Wanda Pires,Alex Moreira,Beatriz Lacerda,César Antunes,Débora Castro,Everton Luz,Fernanda Cunha,Gustavo Peixoto,Helena Braga,Ivan Siqueira,Joana Prates,Kléber Simões,Lúcia Ventura,Mauro Fagundes,Natália Borges,Otávio Rangel,Priscila Amaral,Reginaldo Viana,Simone Dutra,Thiago Galvão,Vera Lúcia Santos,Wagner Tavares,Zilda Carvalho'.split(',');

  // distribuição fictícia: 'São Marcos' fica com poucas pessoas para mostrar a proteção de grupos pequenos
  var SETORES_DEMO = ['Escritório LEM', 'Escritório LEM', 'Escritório Barreiras', 'Sudotex', 'Sudotex', 'Liberdade', 'Liberdade', "El'dourado", 'Placas', 'Placas', 'Vale do Ouro', 'Vale do Ouro'];
  function semear() {
    var m = GAS_DEMO.mem(), pg = programa_(), hoje = pg.hoje;
    ['Participantes', 'Respostas', 'Roda'].forEach(function (n) {
      m.sheets[n] = (m.sheets[n] || []).filter(function (r, i) { return i === 0 || String(r[0]).indexOf('ficticio-') !== 0; });
    });
    var s = 11; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var P = aba_('Participantes', CAB_P), R = aba_('Respostas', CAB_R), W = aba_('Roda', CAB_W);
    NOMES.forEach(function (n, i) {
      var id = 'ficticio-' + i, setor = i === 3 || i === 40 ? 'São Marcos' : SETORES_DEMO[Math.floor(rnd() * SETORES_DEMO.length)];
      P.appendRow([id, n, chaveNome_(n), (1965 + Math.floor(rnd() * 38)) + '-0' + (1 + Math.floor(rnd() * 9)) + '-1' + Math.floor(rnd() * 9), soma(pg.inicio, -3) + ' 10:00:00', 'sim', setor]);
      var base = 0.75 + rnd() * 1.0 + ({ 'Placas': -0.3, 'Sudotex': -0.2, 'Escritório LEM': 0.25 }[setor] || 0), ader = rnd() < 0.6 ? 0.95 : 0.55 + rnd() * 0.3;
      var notas = AREAS.map(function (a, j) { return Math.max(1, Math.min(10, Math.round(3 + base * 3 + [-0.5, -1.5, -1.8, 1.2, 0, 0, 0.5, -2, -0.6, 0.4][j] + rnd() * 3 - 1.5))); });
      W.appendRow([id, 'inicial'].concat(notas).concat([soma(pg.inicio, -1) + ' 12:00:00']));
      for (var d = 0; d < pg.dias; d++) {
        var data = soma(pg.inicio, d);
        if (data > hoje || (data === hoje && rnd() < 0.5) || rnd() > ader) continue;
        base += rnd() * 0.24 - 0.09;
        var vals = TEMAS.map(function (t, j) { return Math.max(0, Math.min(2, Math.round(base + [-0.45, -0.2, 0, -0.25, -0.1, -0.05, -0.15, 0.25][j] + rnd() * 1.3 - 0.65))); });
        R.appendRow([id, data].concat(vals).concat([data + ' 17:30:00']));
      }
      if (pg.fase === 'depois' || hoje === pg.fim) {
        if (rnd() < 0.8) W.appendRow([id, 'final'].concat(notas.map(function (x, j) { return Math.max(1, Math.min(10, x + Math.round(rnd() * 2.4 - 0.7 + (j === 1 || j === 2 ? 0.6 : 0)))); })).concat([pg.fim + ' 18:00:00']));
      }
    });
    GAS_DEMO.salvar();
  }

  G.JB_DEMO = {
    garantir: function () {
      if (!PropertiesService.getScriptProperties().getProperty('INICIO')) {
        configurar();
        PropertiesService.getScriptProperties().setProperty('INICIO', soma(hojeISO(), -6));
        semear();
      }
    },
    dia: function () { var pg = programa_(); return pg.fase === 'durante' ? Math.round((Date.parse(pg.hoje) - Date.parse(pg.inicio)) / 864e5) + 1 : pg.fase === 'antes' ? 0 : 16; },
    definirDia: function (n) {
      PropertiesService.getScriptProperties().setProperty('INICIO', soma(hojeISO(), -(n - 1)));
      var m = GAS_DEMO.mem(), pg = programa_();
      ['Respostas', 'Roda'].forEach(function (nm) { // tira registros fora do novo período
        m.sheets[nm] = (m.sheets[nm] || []).filter(function (r, i) {
          if (i === 0) return true; if (nm === 'Roda') return r[1] === 'inicial' || pg.fase === 'depois' || pg.hoje === pg.fim;
          return r[1] >= pg.inicio && r[1] <= pg.hoje;
        });
      });
      semear();
    },
    preencherMeusDias: function (id) {
      var pg = programa_(), R = aba_('Respostas', CAB_R), m = GAS_DEMO.mem();
      var tem = {}; m.sheets.Respostas.forEach(function (r) { if (r[0] === id) tem[r[1]] = 1; });
      var b = 1.1;
      for (var d = 0; d < pg.dias; d++) {
        var data = soma(pg.inicio, d); if (data >= pg.hoje) break; if (tem[data]) continue;
        b += Math.random() * 0.4 - 0.2;
        R.appendRow([id, data].concat(TEMAS.map(function (t, j) { return Math.max(0, Math.min(2, Math.round(b + (j === 0 ? -0.5 : 0) + Math.random() * 1.3 - 0.65))); })).concat([data + ' 18:00:00']));
      }
      GAS_DEMO.salvar();
    },
    apagarTudo: function () { GAS_DEMO.apagar(); this.garantir(); }
  };
})(window);

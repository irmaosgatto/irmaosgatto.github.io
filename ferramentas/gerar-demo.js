// Gera demo/backend.js a partir de apps-script/Code.gs, com usuário e senha de demonstração.
// Uso: node ferramentas/gerar-demo.js
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
let s = fs.readFileSync(path.join(raiz, 'apps-script/Code.gs'), 'utf8');
s = s.replace(/var ADMIN_USUARIO = .*;/, "var ADMIN_USUARIO = 'demo';").replace(/var ADMIN_SENHA = .*;/, "var ADMIN_SENHA = 'demo';");
if (!/ADMIN_SENHA = 'demo'/.test(s)) throw new Error('não achei a senha no Code.gs');
fs.writeFileSync(path.join(raiz, 'demo/backend.js'), '/* GERADO AUTOMATICAMENTE a partir de apps-script/Code.gs (demonstração). Não edite. */\n' + s);
console.log('demo/backend.js gerado');

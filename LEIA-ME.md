# Janeiro Branco · Irmãos Gatto Agro

App instalável (PWA) para 15 dias de check-in emocional, com Roda da Vida no início e no fim e painel do organizador para o computador.

**Custo: zero.** Você não instala nenhum programa: só cria três contas gratuitas (Google, GitHub e OneSignal).

## Como as peças se encaixam

| Peça | O que faz | Onde fica |
|---|---|---|
| App do funcionário (`index.html`) | Cadastro, Roda da Vida, check-in diário, devolutiva | GitHub Pages (site gratuito) |
| Painel do organizador (`admin.html`) | Gráficos, participantes, datas, lembrete, link e QR Code | Mesmo site, endereço `.../admin.html` |
| Servidor (`apps-script/Code.gs`) | Guarda tudo numa Planilha Google sua | Google Apps Script |
| Notificações | Lembrete diário para quem ainda não respondeu | OneSignal (gratuito) |

Enquanto o `config.js` estiver com `API_URL: ''`, o app roda em **modo demonstração**, com dados fictícios guardados só no aparelho.

---

## Passo 1 · Planilha e servidor (Google) · 15 minutos

1. Em drive.google.com, crie uma **Planilha Google** nova chamada "Janeiro Branco - Respostas". Use uma conta Google só para o projeto, se possível.
2. Na planilha, abra o menu **Extensões → Apps Script**.
3. Apague o que estiver em `Código.gs` e cole o conteúdo de **apps-script/Code.gs**.
4. Nas primeiras linhas, troque `ADMIN_USUARIO` e `ADMIN_SENHA` pelo seu usuário e sua senha do painel.
5. Clique na engrenagem (**Configurações do projeto**) e confira o fuso horário: **(GMT-03:00) São Paulo**.
6. Volte ao editor, escolha a função **configurar** e clique em **Executar**. Autorize: escolha sua conta, depois "Avançado" e depois "Acessar". O aviso aparece porque o script é seu e não passou por verificação do Google. Isso cria as abas **Participantes**, **Respostas** e **Roda** e liga o lembrete automático (verificado de hora em hora).
7. Clique em **Implantar → Nova implantação →** engrenagem → **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
8. Clique em **Implantar** e copie o **URL do app da Web**, que termina em `/exec`. Mande esse link para o Claude, ou cole no `config.js` em `API_URL`.

> **Atualizou o Code.gs?** Cole o novo conteúdo, rode **configurar** de novo (atualiza os cabeçalhos da planilha) e publique uma nova versão.
>
> Se mudar o Code.gs depois, vá em **Implantar → Gerenciar implantações →** lápis → **Versão: nova versão → Implantar**. Assim o link continua o mesmo.

## Passo 2 · Site do app (GitHub Pages) · 10 minutos

1. Crie uma conta gratuita em github.com.
2. O Claude cria o repositório com estes arquivos para você.
3. No repositório, abra **Settings → Pages**. Em "Branch", escolha **main** e **/ (root)** e clique em **Save**.
4. Em 1 ou 2 minutos, o app fica no ar em `https://SEU-USUARIO.github.io/janeiro-branco/`.
   - Painel: `https://SEU-USUARIO.github.io/janeiro-branco/admin.html`

Quer um endereço próprio, como `bemestar.irmaosgatto.com.br`? Dá para apontar um domínio em Settings → Pages → Custom domain. É opcional.

## Passo 3 (opcional) · Notificações no celular (OneSignal) · 15 minutos

Não é necessário se os lembretes forem pelo WhatsApp. Sem o OneSignal, o app simplesmente não mostra o botão de lembrete.


1. Crie uma conta gratuita em onesignal.com e clique em **New App/Website**. Dê o nome "Janeiro Branco" e escolha **Web**.
2. Em **Integration**, escolha **Custom Code** e preencha:
   - Site name: Janeiro Branco
   - Site URL: `https://SEU-USUARIO.github.io`
   - Ícone: `icons/icon-192.png`
3. Salve. Em **Settings → Keys & IDs**, copie o **App ID** e crie uma **API Key** (chave da API REST).
4. Coloque o **App ID** no `config.js` (o Claude pode fazer isso).
5. No painel do organizador, em **Configurações → Serviço de notificações**, cole o **App ID** e a **chave da API**. A chave fica só no servidor e nunca aparece no app.
6. Teste: no celular, abra o app, toque em **Ativar lembrete diário** e depois, no painel, use **Enviar lembrete agora**.

**Como chega para o funcionário:**
- **Android:** funciona pelo Chrome, instalado ou não. O ideal é instalar.
- **iPhone (iOS 16.4 ou mais novo):** só funciona com o app **instalado na tela de início** pelo Safari (Compartilhar → Adicionar à Tela de Início). O app mostra esse passo a passo.
- O lembrete vai só para quem **ainda não respondeu no dia**, no horário que você escolher no painel.

## Passo 4 · Antes de lançar

1. **Cada pessoa faz 15 dias a partir do dia em que se cadastra.** Assim, cada unidade começa no dia da sua palestra. Quem se cadastra no dia 10 faz o check-in do dia 10 ao dia 24.
   Se quiser, em **Configurações**, defina o **último dia para novos cadastros**. Depois dessa data, o app recusa cadastros novos. Quem já tem cadastro continua entrando normalmente.
2. Copie o link ou baixe o **QR Code** para o telão e o WhatsApp.
3. Faça um teste completo com 2 ou 3 pessoas. Depois apague os testes no painel (Participantes → Excluir).

## Como funciona para o funcionário

1. Cadastro com **nome completo, data de nascimento e setor**, mais o aceite do termo.
2. **Roda da Vida inicial**: notas de 0 a 10 em 10 áreas, com a roda desenhada na hora.
3. **Os 15 dias começam no dia do cadastro** (o dia 1 já vale). O app mostra "Dia N de 15" e as bolinhas dos dias da própria pessoa.
4. **Durante os 15 dias**, um check-in por dia: 8 perguntas com carinhas. Dias perdidos ficam em branco no mapa. Dá para corrigir as respostas do mesmo dia.
5. **No 15º dia da pessoa**, depois do check-in, a pessoa refaz a Roda (final) e abre a **devolutiva**: índice de bem-estar, mapa dos dias, temas, pontos fortes, pontos de atenção com dicas, roda antes e depois, e apoio (CVV 188).
6. Quem trocar de celular entra em **"Já tenho cadastro"** com o mesmo nome e a mesma data de nascimento. Acentos e maiúsculas não importam.

### Roda da Vida (10 áreas)
- **Eu:** Saúde física, Equilíbrio emocional, Descanso e lazer
- **Relações:** Família, Amizades, Vida afetiva
- **Trabalho e crescimento:** Trabalho, Finanças, Aprendizado
- **Sentido:** Propósito e fé

## O painel do organizador
- **Filtro por setor** em Visão geral e Roda da Vida, e uma **comparação entre setores** (índice, adesão, tema mais difícil e área da roda mais baixa). Setores com **menos de 5 pessoas ficam ocultos**, para ninguém ser identificado.
- **O que mostrar à liderança:** Visão geral e Roda da Vida (empresa e setores), sempre sem nomes. As devolutivas individuais são só para a própria pessoa e para a organização.
- A lista de setores fica em **Configurações → Setores** (um por linha). Ela já vem com: Escritório LEM, Escritório Barreiras, Sudotex, Liberdade, El'dourado, Placas, Vale do Ouro e São Marcos.
- **Visão geral:** número de participantes, quem respondeu hoje, adesão, índice do grupo e quantos tiveram muitos dias difíceis. Tem um título automático com o ponto mais frágil do grupo, as barras por tema e o bem-estar dia a dia (dia 1 a 15 de cada pessoa, não datas do calendário). Mostra também quantas pessoas estão no programa e quantas já concluíram. A adesão considera os dias que cada pessoa já teve.
- **Roda da Vida:** a roda média do grupo, início × fim, e as áreas mais baixas.
- **Participantes:** busca, em que dia cada pessoa está, filtro "muitos dias difíceis", devolutiva individual, exclusão (LGPD), **ocultar nomes** para projetar e download em CSV (abre no Excel).
- **Configurações:** último dia para novos cadastros (opcional), setores, link e QR Code.

## Cuidados (LGPD e ética)
- Dados de saúde emocional são **sensíveis**. Combine com a empresa quem guarda os dados e quando serão apagados (sugestão: até 60 dias após a palestra).
- O termo diz que **só a equipe organizadora** vê as respostas individuais, **nunca a chefia**, e que a empresa recebe só resultados do grupo e por setor, sem nomes, de setores com 5 pessoas ou mais. Cumpra isso à risca.
- Nome + data de nascimento é um acesso simples. Um colega que saiba os dois poderia entrar no app de outra pessoa. Se isso preocupar, dá para acrescentar um PIN de 4 números.
- Tenha um caminho de apoio para quem a devolutiva mostrar muitos dias difíceis (RH, plano de saúde, UBS, CVV 188).

## Arquivos
- `index.html`, `js/app.js`: app do funcionário
- `admin.html`, `js/admin.js`: painel
- `js/comum.js`: perguntas, áreas da roda, dicas, gráficos e devolutiva (é aqui que se muda um texto)
- `css/estilo.css`: visual (cores do portal Raízes Gatto)
- `config.js`: endereço do servidor e App ID do OneSignal
- `apps-script/Code.gs`: servidor (vai para o Google, não para o site)
- `demo/`: modo demonstração (`backend.js` é gerado com `node ferramentas/gerar-demo.js`)
- `manifest.webmanifest`, `sw.js`, `icons/`: o que torna o site instalável como app

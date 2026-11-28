(function () {
  var C = window.FUNIL || {};

  // pts = pontuação de cada opção (mesma ordem de opts). Máximo = 25.
  var QS = [
    { k: 'Objetivo', q: 'Qual é o seu objetivo com um imóvel na Flórida?',
      opts: ['Renda com aluguel anual', 'Casa de férias para a família', 'Aluguel por temporada (Airbnb)', 'Reformar ou construir para vender', 'Morar nos Estados Unidos'],
      pts: [2, 1, 2, 2, 2] },
    { k: 'Valor do imóvel', q: 'Qual faixa de valor de imóvel você tem em mente?',
      opts: ['Até US$ 300 mil', 'De US$ 300 mil a 500 mil', 'De US$ 500 mil a 800 mil', 'Acima de US$ 800 mil'],
      pts: [1, 2, 3, 3] },
    { k: 'Entrada disponível', q: 'Quanto você tem disponível para a entrada?',
      opts: ['Até US$ 50 mil', 'De US$ 50 mil a 100 mil', 'De US$ 100 mil a 200 mil', 'Acima de US$ 200 mil'],
      pts: [0, 2, 3, 4] },
    { k: 'Pagamento', q: 'Como você pretende pagar?',
      opts: ['À vista', 'Com financiamento', 'Ainda não sei'],
      pts: [3, 2, 0] },
    { k: 'Visto / residência', q: 'Você tem visto americano ou residência nos EUA?',
      opts: ['Green card ou cidadania americana', 'Visto de turista (B1/B2) válido', 'Outro visto válido (trabalho, investidor)', 'Não tenho visto ou está vencido'],
      pts: [3, 2, 2, 1] },
    { k: 'Comprovação de renda', q: 'Como você comprova a sua renda hoje?',
      opts: ['Empresário/sócio, com imposto de renda', 'Assalariado, com imposto de renda', 'Autônomo ou profissional liberal', 'Renda de investimentos ou aluguéis'],
      pts: [3, 2, 2, 3] },
    { k: 'Já investiu nos EUA', q: 'Você já tem imóvel ou conta bancária nos Estados Unidos?',
      opts: ['Sim, já tenho imóvel ou conta', 'Não, seria a minha primeira vez'],
      pts: [2, 1] },
    { k: 'Prazo', q: 'Quando você pretende comprar?',
      opts: ['Nos próximos 3 meses', 'Entre 3 e 6 meses', 'Entre 6 e 12 meses', 'Ainda estou pesquisando'],
      pts: [5, 3, 1, 0] }
  ];
  var N = QS.length;           // passo do contato = N (último); depois vai direto ao WhatsApp
  var VISTO = 4;               // índice da pergunta de visto
  var RESULTS = ['Renda em dólar com locação anual', 'Casa de férias para a sua família', 'Renda por temporada perto dos parques', 'Reforma ou construção para revenda', 'Mudança para os Estados Unidos'];

  var step = 0, answers = [], enviado = '', envio = Promise.resolve(); // envio do lead ao Chatwoot em andamento
  var $ = function (id) { return document.getElementById(id); };
  var BOTAO = 'Enviar e abrir o WhatsApp';

  // Telefone no formato internacional: com "+" vale o que a pessoa digitou; 10 ou 11 dígitos são tratados como Brasil.
  function telefone(digitado) {
    var d = digitado.replace(/\D/g, '');
    if (digitado.trim().charAt(0) === '+') return '+' + d;
    return d.length === 10 || d.length === 11 ? '+55' + d : '+' + d;
  }

  // Cria contato, conversa e mensagem na caixa "Quiz Site" do Chatwoot (API pública da caixa, sem chave secreta).
  // A conversa nova gera o cartão em "Novo Lead" no funil Realize.
  function enviarChatwoot(lead, t) {
    if (!C.CHATWOOT_URL || !C.CHATWOOT_INBOX) return Promise.resolve();
    var base = C.CHATWOOT_URL.replace(/\/$/, '') + '/public/api/v1/inboxes/' + C.CHATWOOT_INBOX + '/contacts';
    function post(url, corpo) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), keepalive: true })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    }
    var fone = telefone(lead.fone);
    var nome = lead.nome + ' [' + t.temp.toUpperCase() + ']';
    var q = new URLSearchParams(location.search), o = [];
    ['utm_source', 'utm_campaign', 'utm_content'].forEach(function (k) { if (q.get(k)) o.push(q.get(k)); });
    var linhas = ['NOVO LEAD DO QUIZ: ' + t.temp.toUpperCase() + ' (' + t.score + ' de 25 pontos)', '',
      'Nome: ' + lead.nome, 'WhatsApp: ' + fone, 'Abrir conversa: https://wa.me/' + fone.replace(/\D/g, ''), 'E-mail: ' + lead.email, 'Melhor horário: ' + lead.horario, ''];
    rows().forEach(function (r) { linhas.push('• ' + r.k + ': ' + r.v); });
    linhas.push('', 'Estratégia indicada: ' + RESULTS[answers[0]], 'Origem: ' + (o.length ? o.join(' / ') : 'acesso direto'));
    var texto = linhas.join('\n');

    return post(base, { name: nome, email: lead.email, phone_number: fone })
      // se o telefone ou o e-mail forem recusados, o lead entra só com o nome; os dados seguem na mensagem
      .catch(function () { return post(base, { name: nome }); })
      .then(function (contato) {
        var conversas = base + '/' + contato.source_id + '/conversations';
        return post(conversas, {}).then(function (conversa) {
          return post(conversas + '/' + conversa.id + '/messages', { content: texto });
        });
      })
      .catch(function (e) { if (window.console) console.warn('Lead não enviado ao CRM:', e.message); });
  }

  function temperature() {
    var s = 0;
    answers.forEach(function (a, i) { s += QS[i].pts[a]; });
    var t = s >= (C.HOT_MIN || 17) ? 'quente' : s >= (C.WARM_MIN || 10) ? 'morno' : 'frio';
    return { score: s, temp: t };
  }
  function rows() { return QS.map(function (q, i) { return { k: q.k, v: q.opts[answers[i]] }; }); }

  function render() {
    var total = N + 1;
    $('lbl').textContent = 'Etapa ' + (step + 1) + ' de ' + total;
    $('prog').style.width = Math.round((step + 1) / total * 100) + '%';
    $('s-q').classList.toggle('hidden', step >= N);
    $('s-c').classList.toggle('hidden', step !== N);
    $('back').classList.toggle('hidden', step === 0);

    $('intro').classList.toggle('hidden', step !== 0);
    if (step < N) {
      $('q').textContent = QS[step].q;
      var box = $('opts'); box.innerHTML = '';
      QS[step].opts.forEach(function (label, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'opt' + (answers[step] === i ? ' sel' : ''); b.textContent = label;
        b.onclick = function () { answers[step] = i; step++; render(); window.scrollTo(0, 0); };
        box.appendChild(b);
      });
    }
  }

  function validate() {
    var ok = true, n = $('nome').value.trim(), w = $('whats').value.replace(/\D/g, ''), e = $('email').value.trim();
    $('e-nome').textContent = n.length < 2 ? (ok = false, 'Informe seu nome.') : '';
    $('e-whats').textContent = w.length < 10 ? (ok = false, 'Informe um WhatsApp com DDD.') : '';
    $('e-email').textContent = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? (ok = false, 'Informe um e-mail válido.') : '';
    return ok;
  }

  function message(lead) {
    var l = ['Olá! Fiz o quiz de perfil da Realize e quero marcar a minha consultoria estratégica sem custos.', ''];
    rows().forEach(function (r) { l.push('• ' + r.k + ': ' + r.v); });
    l.push('• Melhor horário: ' + lead.horario, '', 'Nome: ' + lead.nome, 'E-mail: ' + lead.email, 'Estratégia indicada: ' + RESULTS[answers[0]]);
    var q = new URLSearchParams(location.search), o = [];
    ['utm_source', 'utm_campaign', 'utm_content'].forEach(function (k) { if (q.get(k)) o.push(q.get(k)); });
    l.push('', '[QUIZ' + (o.length ? ' | ' + o.join(' / ') : '') + ']');
    return l.join('\n');
  }

  // Registra o lead (Pixel e CRM) e leva a pessoa direto ao WhatsApp, com as respostas já escritas.
  function concluir() {
    var lead = { nome: $('nome').value.trim(), fone: $('whats').value, whatsapp: $('whats').value.replace(/\D/g, ''), email: $('email').value.trim(), horario: $('horario').value };
    var t = temperature();
    var destino = waLink(message(lead));
    var chave = [lead.nome, lead.whatsapp, lead.email, answers.join()].join('|');

    // quem volta do WhatsApp e toca de novo, sem mudar nada, não gera outro lead
    if (chave !== enviado) {
      enviado = chave;
      track('Lead', { content_name: 'quiz_florida', status: t.temp, variante: window.VARIANTE });
      envio = enviarChatwoot(lead, t);
      enviarWebhook(lead, t);
    }

    var botao = $('finish');
    botao.disabled = true;
    botao.textContent = 'Abrindo o WhatsApp...';
    // só sai da página depois que o lead foi enviado (ou após 5 segundos de espera)
    var minimo = new Promise(function (ok) { setTimeout(ok, 400); });
    var limite = new Promise(function (ok) { setTimeout(ok, 5000); });
    Promise.all([Promise.race([envio, limite]), minimo]).then(function () {
      track('Contact', { content_name: 'quiz_whatsapp_auto' });
      window.location.href = destino;
    });
  }

  function enviarWebhook(lead, t) {
    if (!C.CRM_WEBHOOK) return;
    var payload = {
      origem: 'quiz-florida', variante: window.VARIANTE, temperatura: t.temp, pontuacao: t.score,
      nome: lead.nome, whatsapp: lead.whatsapp, email: lead.email, melhor_horario: lead.horario,
      visto: QS[VISTO].opts[answers[VISTO]],
      respostas: rows(), estrategia: RESULTS[answers[0]],
      utm: Object.fromEntries(new URLSearchParams(location.search)),
      criado_em: new Date().toISOString(),
      pagina: location.href
    };
    try {
      // Envio "simples" (sem preflight), aceito pelo Google Apps Script. A resposta não é lida; o lead chega mesmo se a pessoa fechar a página.
      fetch(C.CRM_WEBHOOK, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  // ao voltar do WhatsApp (botão "voltar" do navegador), o botão volta a funcionar
  window.addEventListener('pageshow', function () {
    $('finish').disabled = false;
    $('finish').textContent = BOTAO;
  });

  $('back').onclick = function () { step = Math.max(0, step - 1); render(); };
  $('finish').onclick = function () { if (validate()) concluir(); };
  render();
})();

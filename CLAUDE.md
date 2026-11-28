# Quiz de perfil: Realize International Realty

Quiz de 8 perguntas (objetivo, valor do imóvel, entrada, pagamento, visto, renda, experiência nos EUA e prazo) mais contato, que classifica o lead (quente, morno ou frio), manda o lead para o CRM e abre o WhatsApp com as respostas.

Endereço: https://quiz.realizehome.com.br (GitHub Pages deste repositório; o domínio é o arquivo `CNAME`).

Decisões que seguem as da página principal (repositório `funil-florida`):
- Oferta: "consultoria estratégica sem custos". Não usar "gratuita".
- WhatsApp único: o número em `js/config.js` (campo `WHATSAPP`). A mensagem pronta e a referência `[Ref: Quiz Consultoria Estratégica Flórida]` ficam em `js/quiz.js` e `js/track.js`.
- Licença única: BK3596555. Rodapé com redes sociais, Política de Privacidade, Termos de Uso e Cookies iguais aos da página principal.
- Sem promessa absoluta ("aprovado", "blindagem", "se paga sozinho"). O quiz indica uma estratégia, não aprova crédito.
- Pontuação: máximo de 25 pontos; quente a partir de 17, morno a partir de 10 (`HOT_MIN` e `WARM_MIN` em `config.js`).

Pendências: ID do Pixel (`PIXEL_ID`), webhook do CRM (`CRM_WEBHOOK`) e link de agenda (`AGENDA_URL`), se forem usados.

Testar localmente: abrir um servidor simples nesta pasta (`python -m http.server 8766`) e acessar `http://localhost:8766/`.


## Receber os leads (planilha do Google + e-mail)

O quiz envia cada lead, assim que a pessoa conclui o contato, para o endereço que estiver em `CRM_WEBHOOK` (`js/config.js`). O receptor pronto está em `apps-script/Codigo.gs`: grava uma linha na planilha (aba "Leads", colorida por temperatura: quente, morno, frio) e manda um e-mail ao dono da planilha com o resumo e o link do WhatsApp do lead.

Como instalar (uma vez, uns 3 minutos):
1. Crie uma planilha em https://sheets.new (nome sugerido: "Leads Quiz Realize").
2. Menu **Extensões > Apps Script**. Apague o que houver e cole todo o conteúdo de `apps-script/Codigo.gs`. Salve.
3. **Implantar > Nova implantação > tipo "App da Web"**. Em "Executar como", deixe **Eu**; em "Quem tem acesso", escolha **Qualquer pessoa**. Clique em Implantar e autorize quando o Google pedir (é a sua própria conta).
4. Copie o **URL do app da Web** (termina em `/exec`) e cole em `js/config.js`, no campo `CRM_WEBHOOK`. Faça `git commit` e `git push`: o quiz atualiza em cerca de 1 minuto.
5. Teste: preencha o quiz uma vez e confira a linha na planilha e o e-mail. Apague a linha de teste.

Observações:
- O envio usa `mode: no-cors` e texto simples, que é o formato que o Apps Script aceita no navegador. Por isso o quiz não lê a resposta; o lead chega mesmo se a pessoa fechar a página.
- Se mudar o código do Apps Script, é preciso criar uma **nova versão** da implantação (Implantar > Gerenciar implantações > Editar > Nova versão); o URL continua o mesmo.
- Enviar mensagem automática no WhatsApp do lead ou do time exige a API oficial do WhatsApp (ou serviços como Z-API e Evolution), que é paga e precisa de aprovação. O e-mail e a planilha cobrem o recebimento sem isso.

## Estado atual (20/11/2026)

- No ar em https://quiz.realizehome.com.br (GitHub Pages deste repositório, `lauroabrahao/quiz-florida`). O arquivo `CNAME` contém o subdomínio; não apagar. DNS: CNAME `quiz` na Hostinger apontando para `lauroabrahao.github.io`. Mais detalhes da infraestrutura no `CLAUDE.md` do repositório `funil-florida`.
- Ao enviar o contato, o quiz vai direto ao WhatsApp, na mesma aba, com as respostas, o nome e o e-mail na mensagem e a referência `[QUIZ]`. Não há tela de resultado (retirada a pedido da Lauro em 28/11/2026). Espera o envio ao CRM por no máximo 5 segundos. `AGENDA_URL` não é mais usado.
- **Leads no Chatwoot (28/11/2026):** ao concluir, `js/quiz.js` cria contato, conversa e mensagem na caixa "Quiz Site" pela API pública (`CHATWOOT_URL` e `CHATWOOT_INBOX` em `config.js`). No Chatwoot, o funil "Realize" (id 17) tem essa caixa, só a Lauro como agente e criação e atribuição automática de tarefa: o cartão cai em "Novo Lead". A temperatura vai no nome do contato e na mensagem. O identificador da caixa é público; se houver envio falso, criar outra caixa e trocar. `CRM_WEBHOOK` e `apps-script/Codigo.gs` não são usados.
- **Pixel (28/11/2026):** `PIXEL_ID` 983800621247858 ligado; só carrega depois de "Aceitar" no aviso de cookies. Eventos: `PageView`, `Lead` (quiz concluído, sem valor monetário) e `Contact` (ida ao WhatsApp). Os eventos automáticos do Pixel ficam desligados (`autoConfig`), para as respostas não irem para a Meta.
- **Falta alinhar à página principal:** aviso de envio de dados com Política de Privacidade clicável, política de privacidade completa (LGPD) e banner com "Aceitar todos / Rejeitar não essenciais / Gerenciar preferências". Hoje o quiz ainda usa os botões e a política da versão anterior.
- Para trabalhar: `git pull`, editar, `git add -A`, `git commit`, `git push`. O GitHub às vezes cria commits sozinho no `CNAME`; se o push for recusado, `git pull --rebase origin main`.

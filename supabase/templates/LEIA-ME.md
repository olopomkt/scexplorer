# Modelos de e-mail do SC Explorer

Dois grupos de arquivos nesta pasta:

| Arquivo | Quem envia | Quando |
|---|---|---|
| `redefinir-senha.html` | Supabase Auth (Reset Password) | "¿Olvidaste tu contraseña?" e "Ya compré y no me llegó el e-mail" |
| `trocar-email.html` | Supabase Auth (Change Email Address) | "Cambiar e-mail" em Mi cuenta (vai para os dois endereços) |
| `confirmar-cadastro.html` | Supabase Auth (Confirm signup) | Reserva: o cadastro público saiu do app (a conta nasce na compra) |
| `link-magico.html` | Supabase Auth (Magic Link) | Reserva: o app não usa link mágico hoje |
| `resend-boas-vindas-{es,pt,en}.html` | Landing, pela API do Resend (`lib/email.mjs`) | Compra paga com e-mail novo: senha provisória + botão "Entrar no app" |
| `resend-passe-ativado-es.html` | Landing, pela API do Resend | Recompra com e-mail que já tem conta: só avisa o passe novo |

Os quatro do Supabase saem de `scripts/gerar-modelos-email.mjs` (`node scripts/gerar-modelos-email.mjs`). Os do Resend são
amostras geradas pelo código da landing (`SC-EXPLORER-SITE/scripts/gerar-email-amostra.mjs`), para ver como chegam; o
que vale é o código de `lib/email.mjs`.

Cada modelo do Supabase escolhe o idioma por `{{ .Data.idioma }}` (gravado em `user_metadata.idioma` pela compra e
quando a pessoa troca o idioma no app); sem idioma, sai em espanhol rioplatense. Os links vão para
`{{ .SiteURL }}/verificar?token_hash={{ .TokenHash }}&type=…`: o app só confirma quando a pessoa toca, o que protege
contra antivírus de e-mail que "abrem" links e funciona mesmo abrindo em outro aparelho.

## Colar no painel do Supabase

Authentication → Emails → Templates. Em cada um: colar o HTML inteiro do arquivo e o assunto abaixo.

| Modelo no painel | Arquivo | Assunto |
|---|---|---|
| Reset Password | `redefinir-senha.html` | `Creá tu contraseña · SC Explorer` |
| Change Email Address | `trocar-email.html` | `Confirmá tu e-mail nuevo · SC Explorer` |
| Confirm signup | `confirmar-cadastro.html` | `Confirmá tu e-mail · SC Explorer` |
| Magic Link | `link-magico.html` | `Tu enlace para entrar · SC Explorer` |

Assunto em três idiomas (o painel aceita variáveis no assunto; se recusar, fica o espanhol acima):
`{{ if eq .Data.idioma "pt" }}Crie sua senha · SC Explorer{{ else if eq .Data.idioma "en" }}Create your password · SC Explorer{{ else }}Creá tu contraseña · SC Explorer{{ end }}`
(mesma forma para os outros: pt "Confirme seu e-mail novo" / en "Confirm your new e-mail", etc.)

## Configuração do Auth (painel do Supabase)

- **Sign In / Providers → Email**: ligado. **Confirm email: SIM** (recomendado). A conta da compra já nasce confirmada
  (`email_confirm: true` pela Admin API), então a confirmação não atrapalha ninguém e impede cadastro com e-mail alheio.
- **Allow new users to sign up: NÃO**. Quem cria conta é o webhook da compra; o app não tem mais cadastro público.
- **URL Configuration → Site URL**: `https://app.scexplorer.online`
- **Redirect URLs** (exatos):
  - `https://app.scexplorer.online/**`
  - `http://localhost:5180/**` (npm run dev)
  - `http://localhost:5181/**` (npm run preview)
- **Secure email change: ligado** (pede confirmação nos dois endereços; o texto do app já fala isso).
- **Senha**: mínimo 8 caracteres (o app já exige 8 e mede a força).
- **SMTP próprio**: o SMTP padrão do Supabase manda só ~2 e-mails por hora e só para endereços do time. Antes de abrir
  as vendas: Authentication → Emails → SMTP Settings → Resend (`smtp.resend.com`, porta 465, usuário `resend`, senha =
  uma chave do Resend), remetente `SC Explorer <hola@scexplorer.online>`. Depois, em Rate Limits, subir "emails per hour".

## Resend

- Domínio `scexplorer.online` verificado no Resend (SPF/DKIM no DNS) para enviar como `hola@scexplorer.online`.
- O domínio **recebe** e-mail desde 07/12: caixa `soporte@scexplorer.online` no Resend Inboxes (MX no ar). Ela é o
  destino do suporte (`SUPORTE_EMAIL_DESTINO`; vazio = `soporte@`) e o reply-to padrão dos e-mails do app. A mensagem
  que chega à equipe sai com reply-to da pessoa (responder = responder a ela).
- Chaves: `RESEND_API_KEY` no projeto do app (suporte) e no da landing (boas-vindas). Uma chave por projeto, com
  permissão só de envio.

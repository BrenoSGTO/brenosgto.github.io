# Como ligar o registro de presenças e recados

Enquanto `registroUrl` estiver vazio em `assets/js/config.js`, o site leva o convidado ao WhatsApp e avisa que nada foi registrado.

## Opções comparadas

| Opção | A favor | Contra |
|---|---|---|
| **Google Planilha + Apps Script (recomendada)** | Usa a conta Google que vocês já têm, sem mensalidade; presenças e recados na mesma planilha; aprovação com uma caixa de seleção | A resposta pode levar alguns segundos; há cotas diárias, folgadas para um casamento |
| Serviço de formulário (Formspree, Web3Forms) | Muito simples; avisa por e-mail | Conta nova, limite mensal no plano grátis e não resolve o mural |
| Banco na nuvem (Supabase, Firebase) | Rápido e flexível | Conta nova, regras de segurança para manter e um painel mais técnico |

## Passo a passo (uns 10 minutos)

1. Crie uma planilha em <https://sheets.new>. **Não a compartilhe por link**: ela terá nomes e telefones.
2. Na planilha, abra **Extensões > Apps Script**, apague o que houver e cole todo o conteúdo de `registro/Codigo.gs`. Salve.
3. Em **Configurações do projeto**, confira o fuso horário de Brasília.
4. Escolha a função `configurar`, clique em **Executar** e autorize. As abas *Presenças* e *Recados* aparecem na planilha.
5. Clique em **Implantar > Nova implantação > App da Web**, com:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa** (não "qualquer pessoa com Conta do Google")
6. Copie o endereço que termina em `/exec` e cole entre as aspas de `registroUrl`, em `assets/js/config.js`.
7. No `index.html`, aumente o número em `config.js?v=1` para os celulares não usarem a cópia antiga.
8. Publique e teste: envie uma presença e um recado, confira a planilha, marque **Aprovado** no recado e recarregue o site. Depois apague as linhas de teste.

Para desligar, deixe `registroUrl: ''` de novo.

## No dia a dia

- **Recado:** só aparece no site com a caixa **Aprovado** marcada. Desmarque para tirar do ar.
- **Presença:** se alguém responder duas vezes, vale a linha mais recente.
- **Mudou o `Codigo.gs`?** Use **Implantar > Gerenciar implantações > Editar > Nova versão**. O endereço continua o mesmo.
- O endereço `/exec` é público, então alguém pode enviar respostas falsas. Há limite por minuto e campo-isca para robôs; compare os nomes com a lista de convidados.

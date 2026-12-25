# 💍 Site do Casamento — Breno & Maria Helena

Site de casamento moderno, elegante e responsivo com temática rústico chique / boho / terracota, pronto para ser hospedado gratuitamente no **GitHub Pages**.

---

## ✨ Funcionalidades Incluídas

1. **Capa / Hero com Foto do Casal:**
   - Moldura em arco sofisticada com a foto temática de Breno & Maria Helena.
   - Contagem regressiva em tempo real para o dia **20 de Novembro de 2027**.
   - Botões de chamada rápida para confirmação e presentes.

2. **Nossa História:**
   - Versículo/frase romântica inspiradora.
   - Linha do tempo com momentos marcantes (Primeiro Olhar, O Pedido, O Sim).

3. **O Grande Dia (Cerimônia & Festa):**
   - **Local:** Fazenda Brisa do Mar — Palhoça - SC.
   - **Horários:** Cerimônia às 16h30 / Recepção às 18h00.
   - Botões diretos para abrir no **Google Maps** e **Waze**.
   - **Guia de Traje (Dress Code):** Passeio Completo / Rústico com amostras da paleta de cores (Terracota, Oliva, Dourado, Linho, Caramelo).

4. **Confirmação de Presença (RSVP):**
   - Formulário completo para os convidados (nome, WhatsApp, quantidade de convidados, restrições alimentares).
   - Com o registro ligado, grava a resposta em uma planilha Google do casal. Desligado (padrão), leva o convidado ao WhatsApp e avisa que nada foi registrado ainda.

5. **Lista de Presentes com Cotas PIX:**
   - Cards com presentes divertidos da lua de mel (Café na cama, Jantar romântico, Passeio de barco, Dia de Spa, Passagens, Cota livre).
   - Modal com **QR Code dinâmico**, botão com **1 clique para "Copiar Chave PIX"** (`13997766522`) e link para avisar no WhatsApp.

6. **Mural de Recados:**
   - Com o registro ligado, os recados vão para a planilha e aparecem no site depois de aprovados. Desligado, seguem pelo WhatsApp.
   - Como ligar: [`registro/COMO-LIGAR.md`](registro/COMO-LIGAR.md).

7. **Dicas para Convidados:**
   - Informações sobre hospedagem parceira, salões de beleza e estacionamento na fazenda.

---

## 🚀 Como Publicar Gratuitamente no GitHub Pages

1. Crie um novo repositório no seu perfil do [GitHub](https://github.com/new) com o nome que desejar (ex: `casamento` ou `breno-e-noiva.github.io`).
2. Abra o terminal nesta pasta e envie os arquivos:
   ```bash
   git init
   git add .
   git commit -m "Meu site de casamento"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPOSITORIO.git
   git push -u origin main
   ```
3. No GitHub, acesse o repositório, vá em **Settings** > **Pages**.
4. Em **Branch**, selecione `main` e a pasta `/ (root)`. Clique em **Save**.
5. Pronto! Em 1 minuto o site estará no ar no endereço:
   `https://SEU_USUARIO.github.io/casamento`

---

## 🛠️ Manutenção

- **Fotos:** o site usa cópias WebP de `assets/images/otimizadas`; os originais ficam intactos como reserva. Depois de trocar uma foto, rode `py tools/otimizar_imagens.py` (precisa do Pillow) e, se o nome for novo, atualize o `index.html`.
- **Testes:** `py tests/test_site.py` (precisa de `playwright` e `opencv-python-headless`, e usa o Chrome instalado). Nenhum dado sai do computador.
- **Biblioteca de terceiros:** `assets/js/vendor/qrcode.js` é o qrcode-generator 1.4.4, de Kazuhiko Arase (licença MIT).

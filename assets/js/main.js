/**
 * Wedding Website Scripts
 * Maria Helena & Breno — Casamento 2027
 */

document.addEventListener('DOMContentLoaded', () => {
  initModals();
  initNavbar();
  initScrollReveal();
  initCountdown();
  initLookbookFilter();
  initLookbookModal();
  initGiftFilters();
  initGiftsModal();
  initRSVPForm();
  initGuestbook();
});

/* ==========================================================================
   CONFIGURAÇÕES DO PIX & WHATSAPP DO CASAL
   ========================================================================== */
const PIX_KEY_RAW = "13997766522";
const PIX_KEY_BR = "+5513997766522"; // Formato E.164 exigido pelo padrão EMV do Banco Central para chave celular
const PIX_KEY_FORMATTED = "(13) 99776-6522";
const PIX_MERCHANT_NAME = "BRENO";
const PIX_MERCHANT_CITY = "FLORIANOPOLIS";
const WHATSAPP_PHONE = "5513997766522";

/* ==========================================================================
   1. NAVBAR & MENU MOBILE
   ========================================================================== */
function initNavbar() {
  const header = document.querySelector('.site-header');
  const toggleBtn = document.querySelector('.mobile-menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const links = document.querySelectorAll('.nav-link, .nav-cta-btn');

  const onScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toggleBtn && navLinks) {
    const setMenu = (open) => {
      navLinks.classList.toggle('active', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      toggleBtn.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    };

    toggleBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('active')) {
        setMenu(false);
        toggleBtn.focus();
      }
    });

    links.forEach(link => {
      link.addEventListener('click', () => {
        setMenu(false);
      });
    });
  }
}

/* ==========================================================================
   2. ANIMAÇÃO DE SCROLL REVEAL SUAVE & SEGURO
   ========================================================================== */
function initScrollReveal() {
  const revealElements = document.querySelectorAll('.reveal-up');

  // Ativa imediatamente elementos que já estão no campo de visão (incluindo o hero)
  const activateVisibleElements = () => {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    revealElements.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh + 60) {
        el.classList.add('visible');
      }
    });
  };

  activateVisibleElements();

  if (!('IntersectionObserver' in window)) {
    revealElements.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px 60px 0px' });

  revealElements.forEach(el => {
    if (!el.classList.contains('visible')) {
      observer.observe(el);
    }
  });

  // Fallback de segurança contra qualquer atraso ou bug de viewport no celular
  setTimeout(() => {
    document.querySelectorAll('.reveal-up:not(.visible)').forEach(el => {
      el.classList.add('visible');
    });
  }, 1200);
}

/* ==========================================================================
   3. CONTAGEM REGRESSIVA (COUNTDOWN)
   ========================================================================== */
function initCountdown() {
  const weddingDate = new Date('2027-11-20T16:30:00-03:00').getTime();

  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  function updateTimer() {
    const now = new Date().getTime();
    const distance = weddingDate - now;

    if (distance < 0) {
      daysEl.innerText = '00';
      hoursEl.innerText = '00';
      minutesEl.innerText = '00';
      secondsEl.innerText = '00';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.innerText = String(days).padStart(2, '0');
    hoursEl.innerText = String(hours).padStart(2, '0');
    minutesEl.innerText = String(minutes).padStart(2, '0');
    secondsEl.innerText = String(seconds).padStart(2, '0');
  }

  updateTimer();
  setInterval(updateTimer, 1000);
}

/* ==========================================================================
   4. FILTROS DA LISTA DE PRESENTES
   ========================================================================== */
function initGiftFilters() {
  const filterBtns = document.querySelectorAll('.gift-filter-btn');
  const giftCards = document.querySelectorAll('.gift-card');

  filterBtns.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });

      const selectedCategory = btn.getAttribute('data-filter');

      giftCards.forEach(card => {
        const cardCat = card.getAttribute('data-category');
        if (selectedCategory === 'all' || cardCat === selectedCategory) {
          card.classList.remove('hidden-card');
        } else {
          card.classList.add('hidden-card');
        }
      });
    });
  });
}

/* ==========================================================================
   5. GERADOR DE PIX COPIA E COLA (EMV BR CODE BACEN) & MODAL DE PRESENTES
   ========================================================================== */
function formatEMVField(id, value) {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function calculateCRC16(payload) {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function generatePixCopyPaste(amountNumber) {
  const gui = formatEMVField('00', 'br.gov.bcb.pix');
  const key = formatEMVField('01', PIX_KEY_BR);
  const merchantAccountInfo = formatEMVField('26', gui + key);

  let payload =
    formatEMVField('00', '01') + // Payload Format Indicator
    merchantAccountInfo +
    formatEMVField('52', '0000') + // Merchant Category Code
    formatEMVField('53', '986');   // Moeda (986 = Real Brasileiro)

  if (amountNumber && !isNaN(amountNumber) && amountNumber > 0) {
    payload += formatEMVField('54', Number(amountNumber).toFixed(2));
  }

  payload +=
    formatEMVField('58', 'BR') +
    formatEMVField('59', PIX_MERCHANT_NAME) +
    formatEMVField('60', PIX_MERCHANT_CITY) +
    formatEMVField('62', formatEMVField('05', 'CASAMENTOMB')) +
    '6304';

  const crc = calculateCRC16(payload);
  return payload + crc;
}

// Biblioteca de QR Code (local) carregada só quando alguém abre um presente
let qrLibPromise = null;
function loadQrLib() {
  if (!qrLibPromise) {
    qrLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/js/vendor/qrcode.js?v=1.4.4';
      script.onload = () => resolve(window.qrcode);
      script.onerror = () => {
        qrLibPromise = null;
        script.remove();
        reject(new Error('QR Code indisponível'));
      };
      document.head.appendChild(script);
    });
  }
  return qrLibPromise;
}

async function createQrDataUrl(text) {
  const qrcode = await loadQrLib();
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(6, 24);
}

function initGiftsModal() {
  const modal = document.getElementById('pix-modal');
  const giftButtons = document.querySelectorAll('.btn-gift-action');
  const directPixBtn = document.getElementById('copy-direct-pix-btn');

  const modalGiftIcon = document.getElementById('modal-gift-icon');
  const modalGiftTitle = document.getElementById('modal-gift-name');
  const modalGiftValue = document.getElementById('modal-gift-val');
  const pixKeyDisplay = document.getElementById('pix-key-display');
  const copyPayloadBtn = document.getElementById('copy-pix-payload-btn');
  const copyPhoneBtn = document.getElementById('copy-pix-phone-btn');
  const pixQrImage = document.getElementById('pix-qr-img');
  const notifyWhatsBtn = document.getElementById('notify-pix-whats');

  let currentPixPayload = generatePixCopyPaste();

  // Botão da barra rápida de copiar a chave telefone
  if (directPixBtn) {
    directPixBtn.addEventListener('click', () => {
      copyToClipboard(PIX_KEY_RAW, '🌺 Chave PIX (13997766522) copiada com sucesso!');
    });
  }

  if (!modal) return;

  giftButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.gift-card');
      const thumbImg = card ? card.querySelector('.gift-thumb-img') : null;
      const iconEl = card ? card.querySelector('.gift-icon') : null;
      const title = card ? card.querySelector('.gift-title').innerText : 'Presente de Casamento';
      const rawPriceAttr = card ? card.getAttribute('data-price') : null;

      let numericAmount = null;
      let displayPrice = 'Valor Livre';

      if (rawPriceAttr === 'custom') {
        const customInput = document.getElementById('custom-gift-input');
        const val = customInput ? parseFloat(customInput.value) : NaN;
        const typedSomething = customInput && (customInput.value !== '' || customInput.validity.badInput);
        if (typedSomething && !(val >= 1 && val <= 999999.99)) {
          showToast('Digite um valor a partir de R$ 1,00 ou deixe em branco para escolher no banco.');
          customInput.focus();
          return;
        }
        if (val >= 1) {
          numericAmount = val;
          displayPrice = `R$ ${val.toFixed(2).replace('.', ',')}`;
        } else {
          displayPrice = 'Qualquer Valor (Livre)';
        }
      } else if (rawPriceAttr) {
        numericAmount = parseFloat(rawPriceAttr);
        displayPrice = card.querySelector('.gift-price')?.innerText || `R$ ${numericAmount.toFixed(2)}`;
      }

      // Gera o código PIX Copia e Cola Oficial (EMV) com o valor do presente
      currentPixPayload = generatePixCopyPaste(numericAmount);

      if (modalGiftIcon) {
        if (thumbImg) {
          const thumb = document.createElement('img');
          thumb.src = thumbImg.currentSrc || thumbImg.src;
          thumb.alt = '';
          thumb.className = 'gift-thumb-img';
          modalGiftIcon.replaceChildren(thumb);
        } else if (iconEl) {
          modalGiftIcon.innerHTML = iconEl.innerHTML;
        } else {
          modalGiftIcon.innerHTML = '🎁';
        }
      }
      if (modalGiftTitle) modalGiftTitle.innerText = title;
      if (modalGiftValue) modalGiftValue.innerText = displayPrice;
      if (pixKeyDisplay) pixKeyDisplay.innerText = currentPixPayload;

      // Gera o QR Code no próprio aparelho, sem depender de outro site
      if (pixQrImage) {
        const payload = currentPixPayload;
        const qrBox = pixQrImage.parentElement;
        pixQrImage.removeAttribute('src');
        qrBox.hidden = false;
        createQrDataUrl(payload).then(url => {
          if (payload === currentPixPayload) pixQrImage.src = url;
        }).catch(() => {
          if (payload === currentPixPayload) qrBox.hidden = true;
        });
      }

      // Link do WhatsApp para avisar a Maria Helena e o Breno
      if (notifyWhatsBtn) {
        const text = encodeURIComponent(`Olá Maria Helena e Breno! 🌺 Acabei de enviar o presente "${title}" (${displayPrice}) pelo PIX do site do casamento! Muitas felicidades para vocês! ❤️`);
        notifyWhatsBtn.href = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${text}`;
      }

      openModal(modal);
    });
  });

  if (copyPayloadBtn) {
    copyPayloadBtn.addEventListener('click', () => {
      copyToClipboard(currentPixPayload, '✨ Código PIX Copia e Cola copiado! Cole no app do seu banco.');
    });
  }

  if (copyPhoneBtn) {
    copyPhoneBtn.addEventListener('click', () => {
      copyToClipboard(PIX_KEY_RAW, '📱 Chave Telefone 13997766522 copiada!');
    });
  }
}

async function copyToClipboard(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
    return;
  } catch (err) {
    // Navegadores embutidos (Instagram, Facebook) costumam bloquear a API: tenta o modo antigo
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px;';
  // Dentro do modal aberto, porque ele mantém o foco preso
  (document.querySelector('.modal-overlay.active') || document.body).appendChild(area);
  const previousFocus = document.activeElement;
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (err) {
    copied = false;
  }
  area.remove();
  if (previousFocus) previousFocus.focus();

  showToast(copied ? successMsg : 'Não foi possível copiar. Toque e segure o código para copiar.');
}

/* ==========================================================================
   MODAIS: ABRIR, FECHAR E FOCO
   ========================================================================== */
let modalReturnFocus = null;

function openModal(modal) {
  modalReturnFocus = document.activeElement;
  modal.inert = false;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  const closeBtn = modal.querySelector('.modal-close-btn');
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

function closeModal(modal) {
  modal.classList.remove('active');
  modal.inert = true;
  document.body.style.overflow = '';
  if (modalReturnFocus) modalReturnFocus.focus({ preventScroll: true });
  modalReturnFocus = null;
}

function initModals() {
  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.inert = true; // Fechado: fora do alcance do teclado e do leitor de tela
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('.modal-close-btn, #reply-dismiss')) closeModal(modal);
    });
  });

  document.addEventListener('keydown', (e) => {
    const modal = document.querySelector('.modal-overlay.active');
    if (!modal) return;

    if (e.key === 'Escape') {
      closeModal(modal);
    } else if (e.key === 'Tab') {
      const items = Array.from(modal.querySelectorAll('a[href], button:not([disabled])'))
        .filter(el => el.offsetParent !== null);
      const first = items[0];
      const last = items[items.length - 1];
      const outside = !modal.contains(document.activeElement);
      if (e.shiftKey && (outside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

/* ==========================================================================
   6. REGISTRO DE RESPOSTAS (configurado em assets/js/config.js)
   ========================================================================== */
function getRegistryUrl() {
  const url = String((window.CASAMENTO_CONFIG || {}).registroUrl || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ? url : '';
}

async function callRegistry(options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    // Corpo em texto simples: o Apps Script não responde à verificação prévia (CORS) de JSON
    const response = await fetch(getRegistryUrl(), { ...options, signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (!result || result.ok !== true) throw new Error((result && result.erro) || 'resposta inválida');
    return result;
  } finally {
    clearTimeout(timer);
  }
}

function newSubmissionId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function whatsappLink(text) {
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(text)}`;
}

function showReply({ title, text, button, message }) {
  const modal = document.getElementById('reply-modal');
  document.getElementById('reply-title').textContent = title;
  document.getElementById('reply-text').textContent = text;
  const link = document.getElementById('reply-whatsapp');
  link.textContent = button;
  link.href = whatsappLink(message);
  openModal(modal);
}

/**
 * Liga um formulário ao registro. O convidado só vê "registrado" quando o
 * registro responde que gravou; em qualquer outro caso, segue pelo WhatsApp.
 */
function setupReplyForm(form, { read, off, success, failure }) {
  const button = form.querySelector('button[type="submit"]');
  let lastContent = '';
  let submissionId = '';

  if (getRegistryUrl()) {
    form.querySelectorAll('[data-texto-ligado]').forEach(el => {
      el.textContent = el.getAttribute('data-texto-ligado');
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;

    const data = read();
    if (!data) return;

    if (!getRegistryUrl()) {
      showReply(off(data)); // O formulário continua preenchido: nada foi enviado ainda
      return;
    }

    // Tentar de novo com o mesmo conteúdo usa o mesmo código e não duplica a linha
    const content = JSON.stringify(data);
    if (content !== lastContent) {
      lastContent = content;
      submissionId = newSubmissionId();
    }

    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Enviando...';
    let saved = false;
    try {
      await callRegistry({
        method: 'POST',
        body: JSON.stringify({ ...data, id: submissionId, site: form.elements['site'].value })
      });
      saved = true;
    } catch (err) {
      console.warn('Registro não confirmado:', err);
    }
    button.disabled = false;
    button.textContent = label;

    if (saved) {
      lastContent = '';
      form.reset();
    }
    button.focus({ preventScroll: true });
    showReply(saved ? success(data) : failure(data));
  });
}

/* ==========================================================================
   7. CONFIRMAÇÃO DE PRESENÇA (RSVP)
   ========================================================================== */
function initRSVPForm() {
  const form = document.getElementById('rsvp-form');
  if (!form) return;

  const guestsSelect = document.getElementById('rsvp-guests');
  const companionsWrap = document.getElementById('companions-field-wrap');
  const radioCards = form.querySelectorAll('.radio-attendance-card');

  const syncFields = () => {
    companionsWrap.style.display = parseInt(guestsSelect.value, 10) > 1 ? 'flex' : 'none';
    radioCards.forEach(card => {
      card.classList.toggle('selected', card.querySelector('input').checked);
    });
  };
  form.addEventListener('change', syncFields);
  form.addEventListener('reset', () => setTimeout(syncFields));
  syncFields(); // O navegador pode restaurar valores ao voltar para a página

  const buildMessage = (data) => {
    const going = data.vai === 'sim';
    const statusText = going
      ? '🎉 SIM, estarei lá comemorando com vocês!'
      : '😢 Infelizmente não poderei comparecer, mas desejo toda felicidade do mundo!';

    let msg = `Olá Maria Helena e Breno! 🌺 Esta é a minha resposta ao convite de casamento:\n\n*Nome:* ${data.nome}\n*Status:* ${statusText}`;
    if (going) msg += `\n*Total de pessoas:* ${data.pessoas}`;
    if (data.acompanhantes) msg += `\n*Acompanhante(s):* ${data.acompanhantes}`;
    if (data.observacoes) msg += `\n*Observações/Música:* ${data.observacoes}`;
    return msg;
  };

  setupReplyForm(form, {
    read: () => {
      const value = (name) => form.elements[name].value.trim();
      const nome = value('name');
      const telefone = value('phone');
      if (!nome || !telefone) {
        showToast('Por favor, informe seu nome completo e WhatsApp.');
        return null;
      }
      const vai = form.elements['attending'].value;
      const pessoas = value('guests');
      return {
        tipo: 'presenca',
        nome,
        telefone,
        vai,
        pessoas,
        acompanhantes: vai === 'sim' && parseInt(pessoas, 10) > 1 ? value('companions') : '',
        observacoes: value('diet')
      };
    },
    off: (data) => ({
      title: 'Falta só um passo!',
      text: 'Sua resposta ainda não foi enviada. Toque no botão abaixo e envie a mensagem no WhatsApp para ela chegar até nós:',
      button: '💬 Enviar Resposta no WhatsApp',
      message: buildMessage(data)
    }),
    success: (data) => ({
      title: 'Resposta Registrada!',
      text: 'Muito obrigado pelo carinho! Já recebemos sua resposta. Se quiser, mande também um aviso pelo WhatsApp:',
      button: '💬 Avisar no WhatsApp',
      message: buildMessage(data)
    }),
    failure: (data) => ({
      title: 'Não conseguimos confirmar o registro',
      text: 'Para garantir que sua resposta chegue até nós, envie pelo WhatsApp. Ou feche este aviso e tente de novo:',
      button: '💬 Enviar Resposta no WhatsApp',
      message: buildMessage(data)
    })
  });
}

/* ==========================================================================
   8. MURAL DE RECADOS
   ========================================================================== */
function initGuestbook() {
  const form = document.getElementById('guestbook-form');
  const container = document.getElementById('guestbook-messages');
  if (!form || !container) return;

  const buildMessage = (data) =>
    `Olá Maria Helena e Breno! 🌺 Este é o meu recado para vocês:\n\n"${data.recado}"\n\n— ${data.nome}`;

  setupReplyForm(form, {
    read: () => {
      const nome = form.elements['name'].value.trim();
      const recado = form.elements['message'].value.trim();
      if (!nome || !recado) {
        showToast('Por favor, preencha seu nome e recado.');
        return null;
      }
      return { tipo: 'recado', nome, recado };
    },
    off: (data) => ({
      title: 'Falta só um passo!',
      text: 'Seu recado ainda não foi enviado. Toque no botão abaixo e envie a mensagem no WhatsApp para ele chegar até nós:',
      button: '💬 Enviar Recado no WhatsApp',
      message: buildMessage(data)
    }),
    success: (data) => ({
      title: 'Recado Recebido!',
      text: 'Muito obrigado pelo carinho! Ele aparece no mural depois que a gente aprovar.',
      button: '💬 Enviar também no WhatsApp',
      message: buildMessage(data)
    }),
    failure: (data) => ({
      title: 'Não conseguimos confirmar o envio',
      text: 'Para garantir que seu recado chegue até nós, envie pelo WhatsApp. Ou feche este aviso e tente de novo:',
      button: '💬 Enviar Recado no WhatsApp',
      message: buildMessage(data)
    })
  });

  if (getRegistryUrl()) loadGuestbook(container);
}

async function loadGuestbook(container) {
  const status = document.getElementById('guestbook-status');
  status.textContent = 'Carregando os recados...';
  try {
    const { recados } = await callRegistry();
    recados.forEach(item => renderMessage(item, container));
    status.textContent = 'O mural está esperando o primeiro recado. Que tal ser o seu? 🌺';
    status.hidden = recados.length > 0;
  } catch (err) {
    status.textContent = 'Não foi possível carregar os recados agora. Tente de novo mais tarde.';
  }
}

function renderMessage(item, container) {
  const element = (tag, className, text) => {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
  };
  const date = new Date(item.data);
  const card = element('div', 'message-card', '');
  const header = element('div', 'message-card-header', '');
  header.append(
    element('span', 'message-author', item.nome),
    element('span', 'message-date', isNaN(date) ? '' : date.toLocaleDateString('pt-BR'))
  );
  card.append(header, element('p', 'message-body', `"${item.recado}"`));
  container.appendChild(card);
}

/* ==========================================================================
   TOAST HELPER
   ========================================================================== */
function showToast(message) {
  let toast = document.querySelector('.toast-notice');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-notice';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }

  const span = document.createElement('span');
  span.textContent = message;
  toast.replaceChildren(span);
  toast.classList.add('show');

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3400);
}

/* ==========================================================================
   LOOKBOOK DOS CONVIDADOS: FILTROS & MODAL LIGHTBOX INTERATIVO
   ========================================================================== */
function initLookbookFilter() {
  const filterBtns = document.querySelectorAll('.lookbook-filter-btn');
  const lookCards = document.querySelectorAll('.lookbook-card');

  if (!filterBtns.length || !lookCards.length) return;

  filterBtns.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });

      const filter = btn.getAttribute('data-filter');

      lookCards.forEach(card => {
        const categories = (card.getAttribute('data-category') || '').split(' ');
        if (filter === 'all' || categories.includes(filter)) {
          card.classList.remove('is-hidden');
        } else {
          card.classList.add('is-hidden');
        }
      });
    });
  });
}

function initLookbookModal() {
  const modal = document.getElementById('lookbook-modal');
  if (!modal) return;

  const prevBtn = document.getElementById('lookbook-prev-btn');
  const nextBtn = document.getElementById('lookbook-next-btn');

  const modalImg = document.getElementById('modal-look-img');
  const modalBadge = document.getElementById('modal-look-badge');
  const modalTitle = document.getElementById('modal-look-title');
  const modalCounter = document.getElementById('modal-look-counter');
  const modalEle = document.getElementById('modal-look-ele');
  const modalEla = document.getElementById('modal-look-ela');

  let activeIndex = 0;
  let visibleCards = [];

  const updateVisibleCards = () => {
    visibleCards = Array.from(document.querySelectorAll('.lookbook-card:not(.is-hidden)'));
    if (!visibleCards.length) {
      visibleCards = Array.from(document.querySelectorAll('.lookbook-card'));
    }
  };

  const showLook = (index) => {
    updateVisibleCards();
    if (index < 0) index = visibleCards.length - 1;
    if (index >= visibleCards.length) index = 0;
    activeIndex = index;

    const card = visibleCards[activeIndex];
    if (!card) return;

    const img = card.getAttribute('data-img');
    const badge = card.getAttribute('data-badge');
    const title = card.getAttribute('data-title');
    const ele = card.getAttribute('data-ele');
    const ela = card.getAttribute('data-ela');

    if (modalImg) {
      modalImg.onerror = () => {
        modalImg.onerror = null;
        modalImg.src = img;
      };
      modalImg.src = card.getAttribute('data-img-webp') || img;
      modalImg.alt = `Look: ${title}`;
    }
    if (modalBadge) modalBadge.innerText = badge;
    if (modalTitle) modalTitle.innerText = title;
    if (modalCounter) modalCounter.innerText = `Inspiração ${activeIndex + 1} de ${visibleCards.length}`;
    if (modalEle) modalEle.innerText = ele;
    if (modalEla) modalEla.innerText = ela;
  };

  document.querySelectorAll('.lookbook-card').forEach((card) => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-label', `Ampliar foto: ${card.getAttribute('data-title')}`);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
    card.addEventListener('click', () => {
      updateVisibleCards();
      const idx = visibleCards.indexOf(card);
      showLook(idx >= 0 ? idx : 0);
      openModal(modal);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showLook(activeIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showLook(activeIndex + 1);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) return;
    if (e.key === 'ArrowLeft') showLook(activeIndex - 1);
    if (e.key === 'ArrowRight') showLook(activeIndex + 1);
  });
}
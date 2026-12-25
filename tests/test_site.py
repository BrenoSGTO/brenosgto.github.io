"""Testes do site em um Chrome sem janela. Toda rede externa é bloqueada ou simulada.

    py tests/test_site.py [parte-do-nome-do-teste] [pasta-para-capturas]
"""
import base64
import functools
import http.server
import json
import re
import sys
import threading
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
FILTRO = sys.argv[1] if len(sys.argv) > 1 else ""
CAPTURAS = Path(sys.argv[2]) if len(sys.argv) > 2 else None
REGISTRO = "https://script.google.com/macros/s/TESTE/exec"

PLANILHA_FALSA = """
const abas = {}, cache = {};
function Aba() { this.l = []; }
Aba.prototype = {
  getLastRow() { return this.l.length; }, setFrozenRows() {},
  getRange(r, c, n = 1, m = 1) { const l = this.l; return {
    getValues: () => l.slice(r-1, r-1+n).map(x => x.slice(c-1, c-1+m)),
    setValues(v) { v.forEach((x, i) => { l[r-1+i] = x.map(y => typeof y === 'string' && y[0] === "'" ? y.slice(1)
      : (typeof y === 'string' && y[0] === '=' ? 'FORMULA' : y)); }); return this; },
    setFontWeight() {}, insertCheckboxes() {} }; } };
const SpreadsheetApp = { flush() {}, getActiveSpreadsheet: () => ({
  getSheetByName: n => abas[n] || null, insertSheet: n => abas[n] = new Aba() }) };
const LockService = { getScriptLock: () => ({ waitLock() {}, hasLock: () => true, releaseLock() {} }) };
const CacheService = { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => cache[k] = v }) };
const ContentService = { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) };
const postar = o => JSON.parse(doPost({ postData: { contents: JSON.stringify(o) } }));
"""


class Servidor(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def crc16(texto):
    crc = 0xFFFF
    for byte in texto.encode():
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021 if crc & 0x8000 else crc << 1) & 0xFFFF
    return f"{crc:04X}"


def ler_emv(texto):
    campos, i = {}, 0
    while i < len(texto):
        n = int(texto[i + 2:i + 4])
        campos[texto[i:i + 2]] = texto[i + 4:i + 4 + n]
        assert len(campos[texto[i:i + 2]]) == n
        i += 4 + n
    return campos


def conferir_pix(codigo, valor):
    assert codigo[-4:] == crc16(codigo[:-4])
    c = ler_emv(codigo)
    assert list(c) == sorted(c)
    assert c["00"] == "01" and c["52"] == "0000" and c["53"] == "986" and c["58"] == "BR"
    conta = ler_emv(c["26"])
    assert conta["00"].lower() == "br.gov.bcb.pix" and re.fullmatch(r"\+55\d{11}", conta["01"])
    assert 0 < len(c["59"]) <= 25 and 0 < len(c["60"]) <= 15
    assert re.fullmatch(r"[A-Za-z0-9]{1,25}", ler_emv(c["62"])["05"])
    assert c.get("54") == valor, (c.get("54"), valor)


def nova(browser, base, largura=390, altura=844, url="", resposta=None):
    ctx = browser.new_context(viewport={"width": largura, "height": altura}, locale="pt-BR", reduced_motion="reduce")
    pagina = ctx.new_page()
    pagina.set_default_timeout(15000)
    pagina.externos, pagina.envios, pagina.erros, pagina.locais = [], [], [], []

    def rede(rota):
        req = rota.request
        if req.url.startswith(base):
            pagina.locais.append(req.url)
            if req.url.split("?")[0].endswith("config.js") and url:
                return rota.fulfill(content_type="text/javascript", body=f"window.CASAMENTO_CONFIG={{registroUrl:'{url}'}}")
            return rota.continue_()
        if req.url == REGISTRO and resposta:
            pagina.envios.append((req.method, req.post_data))
            corpo = resposta(req)
            if corpo is None:
                return rota.abort()
            return rota.fulfill(json=corpo, headers={"access-control-allow-origin": "*"})
        pagina.externos.append(req.url)
        rota.abort()

    ctx.route("**/*", rede)
    pagina.on("pageerror", lambda e: pagina.erros.append(str(e)))
    pagina.goto(base, wait_until="load")
    return pagina


def preencher_presenca(p):
    p.fill("#rsvp-name", "Convidada Teste")
    p.fill("#rsvp-phone", "(00) 00000-0000")
    p.select_option("#rsvp-guests", "4 ou mais")
    p.fill("#rsvp-companions", "Pessoa A & Pessoa B")
    p.click("#rsvp-form button[type=submit]")
    p.wait_for_selector("#reply-modal.active")


def titulo(p):
    return p.inner_text("#reply-title")


def mensagem(p):
    return parse_qs(urlparse(p.get_attribute("#reply-whatsapp", "href")).query)["text"][0]


def teste_pix(b, base):
    p = nova(b, base, 1280, 900)
    precos = p.eval_on_selector_all(".gift-card", "e => e.map(x => x.dataset.price)")
    for i, preco in enumerate(precos):
        casos = [(preco, preco)] if preco != "custom" else [("", None), ("200.5", "200.50"), ("1", "1.00")]
        for digitado, valor in casos:
            if preco == "custom":
                p.fill("#custom-gift-input", digitado)
            p.locator(".btn-gift-action").nth(i).click()
            p.wait_for_function("document.getElementById('pix-qr-img').naturalWidth > 0", polling=50)
            codigo = p.inner_text("#pix-key-display")
            conferir_pix(codigo, valor)
            if CAPTURAS and i == 0:
                p.wait_for_timeout(400)
                p.screenshot(path=CAPTURAS / "pix.png")
            p.wait_for_timeout(50)
            # Lê a imagem gerada, sem a redução de tela que atrapalha o leitor do OpenCV
            png = p.evaluate("""() => { const i = document.getElementById('pix-qr-img'), c = document.createElement('canvas');
              c.width = c.height = i.naturalWidth; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL().split(',')[1]; }""")
            qr = cv2.imdecode(np.frombuffer(base64.b64decode(png), np.uint8), cv2.IMREAD_COLOR)
            lido = cv2.QRCodeDetector().detectAndDecode(qr)[0]
            assert lido == codigo, (preco, lido)
            p.keyboard.press("Escape")
    for ruim in ("-5", "0", "0.001", "99999999"):
        p.fill("#custom-gift-input", ruim)
        p.locator(".btn-gift-action").last.click()
        assert not p.locator("#pix-modal.active").count(), ruim
    assert not [u for u in p.externos if "fonts.g" not in u], p.externos
    assert not p.erros, p.erros


def teste_desligado(b, base):
    p = nova(b, base)
    preencher_presenca(p)
    assert titulo(p) == "Falta só um passo!" and "ainda não foi enviada" in p.inner_text("#reply-text")
    assert "4 ou mais" in mensagem(p) and "Pessoa A & Pessoa B" in mensagem(p)
    if CAPTURAS:
        p.wait_for_timeout(400)
        p.screenshot(path=CAPTURAS / "presenca-desligada.png")
    p.keyboard.press("Escape")
    assert p.input_value("#rsvp-name") == "Convidada Teste"
    p.locator(".radio-attendance-card").nth(1).click()
    p.click("#rsvp-form button[type=submit]")
    assert "não poderei" in mensagem(p) and "Total de pessoas" not in mensagem(p)
    p.click("#reply-dismiss")
    p.fill("#guest-name", "Teste")
    p.fill("#guest-message", "Felicidades!")
    p.click("#guestbook-form button[type=submit]")
    assert "ainda não foi enviado" in p.inner_text("#reply-text") and "Felicidades!" in mensagem(p)
    assert p.locator(".message-card").count() == 0
    assert p.evaluate("localStorage.length") == 0
    assert not p.erros, p.erros


def teste_ligado(b, base):
    recados = [{"nome": "<b>Ana</b>", "recado": "<img src=x onerror=alert(1)>", "data": "2027-01-02T15:00:00Z"}]
    p = nova(b, base, url=REGISTRO,
             resposta=lambda r: {"ok": True, "recados": recados} if r.method == "GET" else {"ok": True})
    p.wait_for_selector(".message-card")
    assert p.locator("#guestbook-messages img, #guestbook-messages b").count() == 0
    assert "<b>Ana</b>" in p.inner_text(".message-card")
    assert p.inner_text("#rsvp-form button[type=submit]").strip() == "Confirmar Presença Agora"
    preencher_presenca(p)
    assert titulo(p) == "Resposta Registrada!"
    dados = json.loads(p.envios[-1][1])
    assert dados["tipo"] == "presenca" and dados["pessoas"] == "4 ou mais" and dados["site"] == "" and dados["id"]
    assert p.input_value("#rsvp-name") == ""
    p.click("#reply-dismiss")
    p.fill("#guest-name", "Teste")
    p.fill("#guest-message", "Oi")
    p.click("#guestbook-form button[type=submit]")
    p.wait_for_selector("#reply-modal.active")
    assert titulo(p) == "Recado Recebido!" and p.locator(".message-card").count() == 1


def teste_falha(b, base):
    for corpo in (None, {"ok": False, "erro": "x"}):
        p = nova(b, base, url=REGISTRO, resposta=lambda r, corpo=corpo: corpo)
        preencher_presenca(p)
        assert titulo(p) == "Não conseguimos confirmar o registro"
        assert p.input_value("#rsvp-name") == "Convidada Teste"
        p.keyboard.press("Escape")
        p.click("#rsvp-form button[type=submit]")
        p.wait_for_selector("#reply-modal.active")
        ids = [json.loads(d)["id"] for m, d in p.envios if m == "POST"]
        assert len(ids) == 2 and ids[0] == ids[1]


def teste_apps_script(b, base):
    p = b.new_page()
    p.add_script_tag(content=PLANILHA_FALSA + (RAIZ / "registro" / "Codigo.gs").read_text(encoding="utf-8"))
    r = p.evaluate("""() => {
      const r = {}, pres = { tipo:'presenca', id:'aaaaaaaa1', nome:'=1+1', telefone:'+55', vai:'sim', pessoas:'2', acompanhantes:'X' };
      r.vazio = JSON.parse(doGet()); configurar();
      r.ok = postar(pres); r.repetido = postar(pres); r.presencas = abas['Presenças'].l.length;
      r.nome = abas['Presenças'].l[1][1];
      r.nao = postar({ ...pres, id:'aaaaaaaa2', vai:'nao' }); r.totalNao = abas['Presenças'].l[2][4];
      r.robo = postar({ ...pres, id:'aaaaaaaa3', site:'spam' });
      r.invalidos = [{}, {tipo:'x', id:'aaaaaaaa4'}, { ...pres, id:'aaaaaaaa5', nome:' ' }].map(x => postar(x).ok);
      r.lixo = JSON.parse(doPost({ postData: { contents: '{' } })).ok;
      r.recado = postar({ tipo:'recado', id:'bbbbbbbb1', nome:'Ana', recado:'Oi' });
      r.antes = JSON.parse(doGet()).recados; abas['Recados'].l[1][3] = true; r.depois = JSON.parse(doGet()).recados;
      for (let i = 0; i < 60; i++) r.ultimo = postar({ ...pres, id: 'cccccccc' + i });
      return r; }""")
    assert r["vazio"] == {"ok": True, "recados": []}
    assert r["ok"]["ok"] and r["repetido"]["ok"] and r["presencas"] == 2 and r["nome"] == "=1+1"
    assert r["nao"]["ok"] and r["totalNao"] == "0" and not r["robo"]["ok"]
    assert r["invalidos"] == [False] * 3 and not r["lixo"]
    assert r["recado"]["ok"] and r["antes"] == [] and len(r["depois"]) == 1
    assert set(r["depois"][0]) == {"nome", "recado", "data"} and r["ultimo"]["erro"] == "muitos_envios"


def teste_telas(b, base):
    for largura in (320, 390, 768, 1280):
        p = nova(b, base, largura, 844)
        inicial = [u for u in p.locais if "/images/" in u]
        assert p.evaluate("document.documentElement.scrollWidth") <= largura
        largos = p.evaluate("""() => [...document.querySelectorAll('main *, footer *')].filter(e => {
          const r = e.getBoundingClientRect();
          return r.width && r.right > innerWidth + 1 && !e.closest('[aria-hidden],.campo-isca'); }).map(e => e.className)""")
        assert not largos, (largura, largos)
        total = p.evaluate("""async () => {
          const imgs = [...document.querySelectorAll('main img')];
          for (const i of imgs) { i.loading = 'eager'; await i.decode(); }
          return performance.getEntriesByType('resource').filter(e => e.name.includes('/images/')).reduce((s, e) => s + e.encodedBodySize, 0); }""")
        assert all(u.endswith(".webp") for u in p.locais if "/images/" in u)
        print(f"  {largura}px: {len(inicial)} imagens na abertura; página inteira {total / 1e6:.2f} MB de fotos")
        if CAPTURAS:
            p.wait_for_timeout(700)
            p.screenshot(path=CAPTURAS / f"pagina-{largura}.png", full_page=True)
            p.screenshot(path=CAPTURAS / f"topo-{largura}.png")
        assert not p.erros, p.erros


def teste_teclado(b, base):
    p = nova(b, base)
    menu = p.locator(".mobile-menu-toggle")
    assert not p.locator("#menu-principal a").first.is_visible()
    menu.click()
    assert menu.get_attribute("aria-expanded") == "true" and p.locator("#menu-principal a").first.is_visible()
    p.keyboard.press("Escape")
    assert menu.get_attribute("aria-expanded") == "false"
    card = p.locator(".lookbook-card").first
    card.focus()
    p.keyboard.press("Enter")
    p.wait_for_timeout(400)
    foco = "document.activeElement.id"
    assert p.evaluate(foco) == "lookbook-modal-close"
    assert p.evaluate("document.getElementById('modal-look-img').naturalWidth") == 896
    if CAPTURAS:
        p.screenshot(path=CAPTURAS / "look-390.png")
    # No celular, a dica no fim da descrição precisa ser alcançável pela rolagem
    p.locator(".lookbook-modal-tips").evaluate("""e => { const c = e.closest('.lookbook-modal-info-col'); c.scrollTop = c.scrollHeight; }""")
    assert p.evaluate("""() => document.querySelector('.lookbook-modal-tips').getBoundingClientRect().bottom
      <= document.querySelector('.modal-card-lookbook').getBoundingClientRect().bottom""")
    for _ in range(6):
        p.keyboard.press("Tab")
        assert p.evaluate("!!document.activeElement.closest('#lookbook-modal')")
    p.keyboard.press("ArrowRight")
    assert "2 de 19" in p.inner_text("#modal-look-counter").lower()
    p.keyboard.press("Escape")
    assert p.evaluate("document.activeElement.classList.contains('lookbook-card')")
    p.click(".lookbook-filter-btn[data-filter=tenis]")
    assert p.locator(".lookbook-filter-btn[aria-pressed=true]").count() == 1
    sem_nome = p.evaluate("""() => [...document.querySelectorAll('input,select,textarea')]
      .filter(e => !e.labels?.length && !e.getAttribute('aria-label')).map(e => e.id)""")
    assert not sem_nome, sem_nome
    assert not p.evaluate("""() => { const v = {}; document.querySelectorAll('[id]').forEach(e => v[e.id] = (v[e.id]||0)+1);
      return Object.keys(v).filter(k => v[k] > 1); }""")


def main():
    falhas = 0
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Servidor, directory=str(RAIZ)))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{servidor.server_port}/"
    with sync_playwright() as pw:
        navegador = pw.chromium.launch(channel="chrome")
        for nome, teste in list(globals().items()):
            if nome.startswith("teste_") and FILTRO in nome:
                try:
                    teste(navegador, base)
                    print("ok   ", nome)
                except Exception as erro:
                    falhas += 1
                    print("FALHA", nome, type(erro).__name__, erro, "linha", erro.__traceback__.tb_next and erro.__traceback__.tb_next.tb_lineno)
        navegador.close()
    servidor.shutdown()
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main()

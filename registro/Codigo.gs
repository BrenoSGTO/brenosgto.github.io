/**
 * Registro de presenças e recados do site do casamento.
 * Cole este arquivo no Apps Script de uma planilha Google (veja COMO-LIGAR.md).
 *
 * - Presenças: ficam só na planilha. Nenhum endereço público as devolve.
 * - Recados: só aparecem no site depois que a caixa "Aprovado" é marcada.
 *
 * @OnlyCurrentDoc
 */

var ABA_PRESENCAS = 'Presenças';
var ABA_RECADOS = 'Recados';
var CABECALHO_PRESENCAS = ['Recebido em', 'Nome', 'WhatsApp', 'Vai?', 'Total de pessoas', 'Acompanhantes', 'Restrições / música', 'Código'];
var CABECALHO_RECADOS = ['Recebido em', 'Nome', 'Recado', 'Aprovado', 'Código'];
var MAX_ENVIOS_POR_MINUTO = 40;
var MAX_RECADOS_NO_SITE = 200;

/** Rode uma vez pelo editor: cria as abas e pede a autorização. */
function configurar() {
  obterAba_(ABA_PRESENCAS, CABECALHO_PRESENCAS);
  obterAba_(ABA_RECADOS, CABECALHO_RECADOS);
}

function doGet() {
  var aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_RECADOS);
  var recados = [];
  if (aba && aba.getLastRow() > 1) {
    recados = aba.getRange(2, 1, aba.getLastRow() - 1, 4).getValues()
      .filter(function (linha) { return linha[3] === true; })
      .slice(-MAX_RECADOS_NO_SITE)
      .reverse()
      .map(function (linha) {
        return {
          data: linha[0] instanceof Date ? linha[0].toISOString() : '',
          nome: String(linha[1]),
          recado: String(linha[2])
        };
      });
  }
  return json_({ ok: true, recados: recados });
}

function doPost(e) {
  var trava = LockService.getScriptLock();
  try {
    var corpo = (e && e.postData && e.postData.contents) || '';
    if (!corpo || corpo.length > 10000) return json_({ ok: false, erro: 'envio_invalido' });
    var dados = JSON.parse(corpo);
    if (!dados || dados.site) return json_({ ok: false, erro: 'envio_invalido' }); // campo-isca para robôs

    var id = String(dados.id || '');
    if (!/^[\w-]{8,64}$/.test(id)) return json_({ ok: false, erro: 'envio_invalido' });

    var aba, colunaId, linha;
    if (dados.tipo === 'presenca') {
      var nome = texto_(dados.nome, 120);
      var telefone = texto_(dados.telefone, 30);
      if (!nome || !telefone || ['sim', 'nao'].indexOf(dados.vai) < 0) return json_({ ok: false, erro: 'campos_obrigatorios' });
      var vai = dados.vai === 'sim';
      aba = [ABA_PRESENCAS, CABECALHO_PRESENCAS];
      linha = [new Date(), nome, telefone, vai ? 'Sim' : 'Não', vai ? texto_(dados.pessoas, 20) : '0',
        vai ? texto_(dados.acompanhantes, 500) : '', texto_(dados.observacoes, 1000), id];
    } else if (dados.tipo === 'recado') {
      var autor = texto_(dados.nome, 120);
      var recado = texto_(dados.recado, 1000);
      if (!autor || !recado) return json_({ ok: false, erro: 'campos_obrigatorios' });
      aba = [ABA_RECADOS, CABECALHO_RECADOS];
      linha = [new Date(), autor, recado, false, id];
    } else {
      return json_({ ok: false, erro: 'envio_invalido' });
    }

    trava.waitLock(15000);
    var folha = obterAba_(aba[0], aba[1]);
    colunaId = aba[1].length;

    // Reenvio do mesmo formulário (ex.: internet caiu na resposta) não duplica a linha.
    if (folha.getLastRow() > 1) {
      var ids = folha.getRange(2, colunaId, folha.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) return json_({ ok: true });
      }
    }
    if (excedeuLimite_()) return json_({ ok: false, erro: 'muitos_envios' });

    var destino = folha.getLastRow() + 1;
    folha.getRange(destino, 1, 1, linha.length).setValues([linha.map(comoTexto_)]);
    if (dados.tipo === 'recado') folha.getRange(destino, 4).insertCheckboxes();
    SpreadsheetApp.flush();
    return json_({ ok: true });
  } catch (erro) {
    console.error(erro);
    return json_({ ok: false, erro: 'falha_interna' });
  } finally {
    if (trava.hasLock()) trava.releaseLock();
  }
}

function obterAba_(nome, cabecalho) {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  var aba = planilha.getSheetByName(nome);
  if (!aba) {
    aba = planilha.insertSheet(nome);
    aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

function texto_(valor, maximo) {
  return String(valor === undefined || valor === null ? '' : valor).trim().slice(0, maximo);
}

/** O apóstrofo faz a planilha guardar texto puro: nada digitado no site vira fórmula. */
function comoTexto_(valor) {
  return typeof valor === 'string' && valor ? "'" + valor : valor;
}

function excedeuLimite_() {
  var cache = CacheService.getScriptCache();
  var chave = 'envios-' + Math.floor(Date.now() / 60000);
  var total = Number(cache.get(chave) || 0) + 1;
  cache.put(chave, String(total), 120);
  return total > MAX_ENVIOS_POR_MINUTO;
}

function json_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

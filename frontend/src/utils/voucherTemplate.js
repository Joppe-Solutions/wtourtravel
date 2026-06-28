// src/utils/voucherTemplate.js
//
// Geração centralizada do HTML de Orçamento/Voucher para Passeios
// (Privativos e Compartilhados). Usado por:
//   - PasseiosPrivativos.jsx
//   - PasseiosCompartilhados.jsx
//   - Gerente.jsx (apenas visualização/reimpressão, sem efeito na regra)
//
// REGRA DE NEGÓCIO (atualizada):
//   - O documento é um ORÇAMENTO enquanto as Informações de Pagamento
//     (forma de pagamento) não estiverem preenchidas.
//   - Assim que a forma de pagamento é preenchida e salva, o documento
//     passa a ser tratado como VOUCHER.
//   - A aprovação do gerente NÃO interfere nessa decisão.

const LOGO_BASE64 = 'data:image/jpeg;base64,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iigAooooA5PSP+RpuP8Ael/9CrQ8U/8AILT/AK6j+RrP0j/kabj/AHpf/Qqv+Kf+QWn/AF1H8jXiUl/stf1l+QEOj6RaT6ak88XmPJn7zH5RnAAx9Ki1+Z/Ot9Lt/lTaPl9cnAB9uK19D/5Atr/un+ZrI8RW8kN5FfxJuVcbvYqcjPt/hUzpKngVOmtWld9dbXA0YPD+nxQ7ZIvMb+JmY/48Vk6HEqa/dxBf3e2RdvsGAq6PFFs6fLbzNL2jwOv1z/SqWgeZ/wAJBceau2Ty2LL6EsCaVX6tz0VQt8S2/r8wFsN2keIGtm/1Enyr9Dyp/p+Jp/iGZr3UINNh/vfN/vHp+Q5/GrPiWz861S7j/wBZB9712n/A/wBag8O27XVzLqU3zNuKq3uep/p+dKcJwk8HFaSd15J7/cBV1cxJqFvYNK0drCqq348k/XFXGl8OND5fyqP7yo+788ZpuuWkkV+moxRedHx5i4z09R6EVImuaO8e5rXa393ylP69KHCMa84z5Vtbm7dLAR+GLhvOuLTfujX54/zwfzyKi8Nf8ha4/wCuZ/8AQhWzpdzBdwtNBa+Su7H3ANw9eKxvDX/IWuP+uZ/9CFVyciopSuubT07fIDrKKKK90AooooAKKKKACiiigBjxo/3lVvqM0+iiklYAooopgFFFFADSu4c0KqqNqjFOopWW4BRRRTAKKKKACiiigAooooAMUUUUrAFIRS0UwIlhjT5liVT7AVLiiipUUtkAUUUVVgCofs8Gd3lR5/3RU1FS4p7gFGKKKoAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA/9k=';

export function isPagamentoPreenchido(dados) {
  return Boolean(dados?.formaPagamento);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function formatarMoeda(valor) {
  const n = Number(valor || 0);
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatarDataHora(valor) {
  if (!valor) return '-';
  try {
    return new Date(valor).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function gerarCodigoDocumento(prefixo, id) {
  const data = new Date();
  const ano = data.getFullYear();
  const idPart = id ? String(id).padStart(5, '0') : String(Date.now()).slice(-5);
  return `${prefixo}-${ano}-${idPart}`;
}

export function abrirDocumentoPasseio(dados, tipo, id, tipoDocumentoForcado) {
  const html = montarHtmlDocumento(dados, tipo, id, tipoDocumentoForcado);
  const janela = window.open('', '_blank');
  if (!janela) {
    alert('Não foi possível abrir a janela de impressão. Verifique se o bloqueador de pop-ups está desativado.');
    return;
  }
  janela.document.write(html);
  janela.document.close();
}

function montarHtmlDocumento(dados, tipo, id, tipoDocumentoForcado) {
  const isPrivativo = tipo === 'privativo' || tipo === 'personalizado';
  const podeSerVoucher = isPagamentoPreenchido(dados);
  const isVoucher = tipoDocumentoForcado === 'voucher'
    ? podeSerVoucher
    : tipoDocumentoForcado === 'orcamento'
      ? false
      : podeSerVoucher;

  const codigoDocumento = gerarCodigoDocumento(isVoucher ? 'VCH' : 'ORC', id);
  const passageiro = dados.passageiro || {};
  const previa = dados.previa || {};

  const tipoDocLabel = isVoucher ? 'Voucher' : 'Orçamento';
  const tipoPasseioLabel = isPrivativo ? 'Privativo' : 'Compartilhado';

  const agora = new Date();
  const emitidoEm = agora.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

  // ── Roteiro pill ─────────────────────────────────────────────────────────
  const roteiroNome = isPrivativo
    ? escapeHtml(dados.itinerarioNome || dados.roteiro || '')
    : escapeHtml(dados.atracaoNome || '');
  const roteiroHtml = roteiroNome
    ? `<div class="roteiro-tag">&#128507; ${roteiroNome.toUpperCase()}</div>`
    : '';

  // ── Embarque / Desembarque ────────────────────────────────────────────────
  const temRota = dados.locaisEmbarque || dados.localDesembarque;
  const blocoRota = temRota ? `
    <div class="route-row">
      <div class="route-point">
        <div class="route-label"><span class="route-dot green"></span>Embarque</div>
        <div class="route-name">${escapeHtml(dados.locaisEmbarque) || '&#8212;'}</div>
      </div>
      <div class="route-point">
        <div class="route-label"><span class="route-dot red"></span>Desembarque</div>
        <div class="route-name">${escapeHtml(dados.localDesembarque) || '&#8212;'}</div>
      </div>
    </div>` : '';

  const blocoObsEmbarque = dados.observacoesEmbarque ? `
    <div class="obs-box">
      <div class="obs-label">Observa&#231;&#245;es de Embarque</div>
      <div class="obs-text">${escapeHtml(dados.observacoesEmbarque)}</div>
    </div>` : '';

  // ── Serviços inclusos (privativo) ─────────────────────────────────────────
  const ORDEM_CAT = { passeio: 1, ingresso: 2, restaurante: 3 };
  const ICON_CAT  = { passeio: '&#128506;', ingresso: '&#127903;', restaurante: '&#127869;', outros: '&#128204;' };
  const LABEL_CAT = { passeio: 'Passeios', ingresso: 'Ingressos', restaurante: 'Restaurantes', outros: 'Outros' };
  const BG_CAT    = { passeio: '#EDE8FF', ingresso: '#FEF3C7', restaurante: '#DCFCE7', outros: '#F1F5F9' };

  let blocoServicos = '';
  if (isPrivativo) {
    const sorted = [...(dados.itinerarios || [])].sort((a, b) => {
      const oa = ORDEM_CAT[(a.classificacao || '').toLowerCase()] ?? 99;
      const ob = ORDEM_CAT[(b.classificacao || '').toLowerCase()] ?? 99;
      return oa - ob;
    });

    const groups = sorted.reduce((acc, it) => {
      const cat = (it.classificacao || 'outros').toLowerCase();
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(it);
      return acc;
    }, {});

    const svcsHtml = Object.entries(groups).map(([cat, itens]) => `
      <div class="sub-group-label">${LABEL_CAT[cat] || escapeHtml(cat)}</div>
      <div class="services-grid">
        ${itens.map(it => `
          <div class="service-item">
            <div class="service-icon" style="background:${BG_CAT[cat] || '#F1F5F9'}">${ICON_CAT[cat] || '&#128204;'}</div>
            <div class="service-name">${escapeHtml(it.nome)}${it.descricao ? ` <em style="font-size:12px;color:var(--ink-light);font-style:normal;">(${escapeHtml(it.descricao)})</em>` : ''}</div>
            <div class="service-check">&#10003;</div>
          </div>`).join('')}
      </div>`).join('');

    const restLegacy = dados.restaurantes || [];
    const restHtml = restLegacy.length > 0 ? `
      <div class="sub-group-label">Restaurantes</div>
      <div class="services-grid">
        ${restLegacy.map(r => `
          <div class="service-item">
            <div class="service-icon" style="background:#DCFCE7">&#127869;</div>
            <div class="service-name">${escapeHtml(r.nome)}${r.cidade ? ` <em style="font-size:12px;color:var(--ink-light);font-style:normal;">(${escapeHtml(r.cidade)})</em>` : ''}</div>
            <div class="service-check">&#10003;</div>
          </div>`).join('')}
      </div>` : '';

    blocoServicos = svcsHtml + restHtml;
  }

  // ── Valores / PAX ─────────────────────────────────────────────────────────
  const adultos  = previa.adultos  ?? 0;
  const criancas = previa.criancas ?? 0;
  const idosos   = previa.idosos   ?? 0;
  const totalPax = adultos + criancas + idosos;

  const bkParts = [];
  if (adultos  > 0) bkParts.push(`${adultos} adulto${adultos  !== 1 ? 's' : ''}`);
  if (criancas > 0) bkParts.push(`${criancas} crian&#231;a${criancas !== 1 ? 's' : ''}`);
  if (idosos   > 0) bkParts.push(`${idosos} idoso${idosos   !== 1 ? 's' : ''}`);

  // ── Pagamento (voucher) ──────────────────────────────────────────────────
  const blocoPagamento = isVoucher ? `
    <div class="section">
      <div class="section-title">Informa&#231;&#245;es de Pagamento</div>
      <div class="info-grid">
        <div class="field-card">
          <div class="field-label">Forma de Pagamento</div>
          <div class="field-value">${escapeHtml(dados.formaPagamento) || '&#8212;'}</div>
        </div>
        <div class="field-card">
          <div class="field-label">Modalidade</div>
          <div class="field-value">${escapeHtml(dados.modalidadePagamento) || '&#8212;'}</div>
        </div>
        ${dados.numeroParcelas ? `
        <div class="field-card">
          <div class="field-label">Parcelamento</div>
          <div class="field-value">${dados.numeroParcelas}x de R$ ${formatarMoeda(dados.valorParcela)}</div>
        </div>` : ''}
      </div>
    </div>` : '';

  // ── Aviso / Confirmação ───────────────────────────────────────────────────
  const avisoHtml = !isVoucher
    ? `<div class="notice">
        <div class="notice-icon">&#9888;&#65039;</div>
        <div class="notice-text">
          <strong>Aten&#231;&#227;o:</strong> Este documento &#233; um <strong>OR&#199;AMENTO</strong> e n&#227;o constitui confirma&#231;&#227;o do servi&#231;o.
          As informa&#231;&#245;es de pagamento ainda n&#227;o foram registradas. Ap&#243;s o pagamento ser confirmado,
          este documento ser&#225; convertido em <strong>Voucher</strong>. V&#225;lido por <strong>48 horas</strong> a partir da emiss&#227;o.
        </div>
      </div>`
    : `<div class="notice" style="background:#ECFDF5;border-color:#A7F3D0;">
        <div class="notice-icon">&#9989;</div>
        <div class="notice-text" style="color:#065F46;">
          <strong>Pagamento confirmado.</strong> Este Voucher &#233; o comprovante oficial de
          contrata&#231;&#227;o do servi&#231;o. Apresente-o no dia do passeio.
        </div>
      </div>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(tipoDocLabel)} de Passeio ${escapeHtml(tipoPasseioLabel)} &#8212; ${escapeHtml(codigoDocumento)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
<style>
  :root {
    --brand-purple: #5B3FD9;
    --brand-yellow: #F5C518;
    --ink:          #1A1A2E;
    --ink-light:    #8888AA;
    --surface:      #F7F6FF;
    --surface-card: #FFFFFF;
    --border:       #E4E0F7;
    --green:        #22C55E;
    --red:          #EF4444;
    --radius:       12px;
    --radius-sm:    8px;
  }

  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body {
    font-family: 'Inter', 'Segoe UI', system-ui, Arial, sans-serif;
    background: var(--surface);
    color: var(--ink);
    -webkit-font-smoothing: antialiased;
  }

  /* ── WRAPPER ── */
  .screen-wrapper {
    max-width: 860px;
    margin: 0 auto;
    padding: 32px 16px 64px;
  }

  /* ── PAGE CARD ── */
  .page {
    background: var(--surface-card);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 8px 32px rgba(91,63,217,0.12);
    margin-bottom: 32px;
  }

  /* ── HEADER (página 1) ── */
  .page-header {
    background: #ffffff;
    border-bottom: 2px solid var(--border);
    padding: 24px 40px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    flex-wrap: wrap;
  }
  .logo-block {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .logo-icon {
    width: 52px;
    height: 52px;
    border: 3px solid var(--brand-yellow);
    border-radius: 10px;
    overflow: hidden;
    flex-shrink: 0;
    background: #fff;
  }
  .logo-icon img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .logo-text .company {
    font-size: 9px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink-light);
    margin-bottom: 2px;
  }
  .logo-text .doc-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-light);
    margin-bottom: 1px;
  }
  .logo-text .title {
    font-size: 22px;
    font-weight: 800;
    line-height: 1.1;
    color: var(--brand-purple);
  }
  .doc-badge {
    text-align: right;
    flex-shrink: 0;
  }
  .badge-label {
    display: inline-block;
    color: var(--brand-purple);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 5px 16px;
    border-radius: 6px;
    border: 2px solid var(--brand-purple);
    margin-bottom: 8px;
  }
  .badge-label.voucher {
    color: #059669;
    border-color: #059669;
  }
  .doc-code {
    display: block;
    color: var(--ink-light);
    font-size: 12px;
    font-weight: 500;
    font-family: 'Courier New', monospace;
    letter-spacing: 0.06em;
  }
  .doc-date {
    color: var(--ink-light);
    font-size: 11px;
    margin-top: 3px;
  }

  /* ── HEADER COMPACTO (página 2+) ── */
  .page-header-compact {
    background: #ffffff;
    border-bottom: 2px solid var(--border);
    padding: 18px 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }
  .compact-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .compact-logo {
    width: 40px;
    height: 40px;
    border: 2px solid var(--brand-yellow);
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
  }
  .compact-logo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .compact-company {
    font-size: 9px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink-light);
  }
  .compact-title {
    font-size: 16px;
    font-weight: 800;
    color: var(--brand-purple);
    line-height: 1.2;
    margin-top: 2px;
  }

  /* ── PAGE BODY ── */
  .page-body {
    padding: 36px 40px 40px;
  }

  /* ── SECTION ── */
  .section {
    margin-bottom: 28px;
  }
  .section:last-child {
    margin-bottom: 0;
  }
  .section-title {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--brand-purple);
    margin-bottom: 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid var(--border);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .section-title::before {
    content: '';
    display: inline-block;
    width: 4px;
    height: 14px;
    background: var(--brand-purple);
    border-radius: 2px;
    flex-shrink: 0;
  }

  /* ── INFO GRID ── */
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .field-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 12px 16px;
  }
  .field-label {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-light);
    margin-bottom: 4px;
  }
  .field-value {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    word-break: break-word;
  }

  /* ── ROUTE ── */
  .route-row {
    display: flex;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    margin-top: 12px;
  }
  .route-point {
    flex: 1;
    padding: 14px 18px;
    background: var(--surface);
  }
  .route-point:first-child {
    border-right: 1px solid var(--border);
  }
  .route-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    margin-right: 6px;
    vertical-align: middle;
    margin-bottom: 1px;
    flex-shrink: 0;
  }
  .route-dot.green { background: var(--green); box-shadow: 0 0 0 3px rgba(34,197,94,0.15); }
  .route-dot.red   { background: var(--red);   box-shadow: 0 0 0 3px rgba(239,68,68,0.15); }
  .route-label {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-light);
    margin-bottom: 6px;
  }
  .route-name {
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
  }

  /* ── ROTEIRO TAG ── */
  .roteiro-tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: linear-gradient(135deg, #EDE8FF, #F5F0FF);
    border: 1px solid #C4B5FD;
    color: var(--brand-purple);
    font-weight: 700;
    font-size: 13px;
    padding: 10px 18px;
    border-radius: var(--radius);
    letter-spacing: 0.02em;
  }

  /* ── SERVICES ── */
  .services-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 4px;
  }
  .sub-group-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--ink-light);
    margin: 14px 0 6px;
    padding-left: 4px;
  }
  .service-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 16px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-card);
  }
  .service-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    flex-shrink: 0;
  }
  .service-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    flex: 1;
  }
  .service-check {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--green);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
  }

  /* ── OBS BOX ── */
  .obs-box {
    margin-top: 12px;
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: var(--radius-sm);
    padding: 11px 14px;
  }
  .obs-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #92400e;
    margin-bottom: 4px;
  }
  .obs-text {
    font-size: 12px;
    color: #78350f;
    line-height: 1.5;
  }

  /* ── PAX TABLE ── */
  .pax-table {
    width: 100%;
    border-collapse: collapse;
    border-radius: var(--radius);
    overflow: hidden;
    border: 1px solid var(--border);
  }
  .pax-table th {
    background: var(--surface);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-light);
    padding: 10px 18px;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }
  .pax-table th:last-child { text-align: center; }
  .pax-table td {
    padding: 12px 18px;
    font-size: 14px;
    font-weight: 500;
    border-bottom: 1px solid var(--border);
  }
  .pax-table tr:last-child td { border-bottom: none; }
  .pax-table td:last-child {
    text-align: center;
    font-weight: 700;
  }

  /* ── TOTAL BLOCK ── */
  .total-block {
    background: linear-gradient(135deg, var(--brand-purple) 0%, #7B5FE9 100%);
    border-radius: var(--radius);
    padding: 24px 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-top: 16px;
  }
  .total-label {
    color: rgba(255,255,255,0.75);
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .total-value {
    color: #fff;
    font-family: 'Playfair Display', 'Georgia', serif;
    font-size: 36px;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .total-value span {
    font-family: 'Inter', 'Segoe UI', system-ui, Arial, sans-serif;
    font-size: 18px;
    vertical-align: super;
    margin-right: 4px;
    font-weight: 700;
  }
  .total-pax-info {
    text-align: right;
    color: rgba(255,255,255,0.65);
    font-size: 12px;
    line-height: 1.6;
  }
  .total-pax-info strong {
    color: var(--brand-yellow);
    display: block;
  }

  /* ── NOTICE ── */
  .notice {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    background: #FFFBEB;
    border: 1px solid #FDE68A;
    border-radius: var(--radius-sm);
    padding: 14px 18px;
    margin-top: 20px;
  }
  .notice-icon {
    font-size: 18px;
    flex-shrink: 0;
    line-height: 1.3;
  }
  .notice-text {
    font-size: 12px;
    line-height: 1.6;
    color: #92400E;
  }
  .notice-text strong { font-weight: 700; }

  /* ── FOOTER ── */
  .page-footer {
    background: var(--surface);
    border-top: 1px solid var(--border);
    padding: 14px 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .footer-text {
    font-size: 11px;
    color: var(--ink-light);
  }
  .footer-code {
    font-size: 11px;
    font-family: 'Courier New', monospace;
    color: var(--brand-purple);
    font-weight: 600;
  }

  /* ── PRINT A4 ── */
  @media print {
    @page { size: A4; margin: 6mm 8mm; }

    body {
      background: #fff !important;
      padding: 0 !important;
    }
    .screen-wrapper {
      max-width: 100%;
      padding: 0;
    }

    .page {
      border-radius: 0 !important;
      box-shadow: none !important;
      margin-bottom: 0 !important;
      overflow: visible !important;
      break-after: page;
      page-break-after: always;
    }
    .page:last-child {
      break-after: avoid;
      page-break-after: avoid;
    }

    /* Tamanhos compactos em impressão */
    .page-header,
    .page-header-compact { padding: 10px 20px !important; }
    .logo-icon           { width: 36px !important; height: 36px !important; }
    .compact-logo        { width: 30px !important; height: 30px !important; }
    .logo-text .title    { font-size: 16px !important; }
    .logo-text .company,
    .logo-text .doc-label,
    .compact-company     { font-size: 7px !important; }
    .compact-title       { font-size: 13px !important; }
    .badge-label         { font-size: 9px !important; padding: 3px 10px !important; margin-bottom: 4px !important; }
    .doc-code            { font-size: 10px !important; }
    .doc-date            { font-size: 9px !important; }

    .page-body    { padding: 14px 20px 18px !important; }
    .section      { margin-bottom: 12px !important; }
    .section-title {
      margin-bottom: 7px !important;
      padding-bottom: 5px !important;
      font-size: 9px !important;
    }
    .section-title::before { height: 11px !important; }

    .info-grid   { gap: 6px !important; }
    .field-card  { padding: 7px 10px !important; }
    .field-value { font-size: 12px !important; }
    .field-label { font-size: 8px !important; margin-bottom: 2px !important; }

    .route-row                { margin-top: 6px !important; }
    .route-point              { padding: 8px 12px !important; }
    .route-name               { font-size: 12px !important; }
    .route-label              { font-size: 8px !important; margin-bottom: 3px !important; }

    .services-grid            { gap: 4px !important; }
    .sub-group-label          { margin: 6px 0 3px !important; font-size: 8px !important; }
    .service-item             { padding: 6px 10px !important; }
    .service-icon             { width: 26px !important; height: 26px !important; font-size: 12px !important; border-radius: 6px !important; }
    .service-name             { font-size: 12px !important; }
    .service-check            { width: 16px !important; height: 16px !important; font-size: 9px !important; }

    .roteiro-tag              { padding: 6px 12px !important; font-size: 11px !important; }

    .obs-box                  { padding: 8px 10px !important; margin-top: 6px !important; }
    .obs-label                { font-size: 8px !important; }
    .obs-text                 { font-size: 11px !important; }

    .pax-table th             { padding: 7px 14px !important; font-size: 9px !important; }
    .pax-table td             { padding: 8px 14px !important; font-size: 12px !important; }

    .total-block              { padding: 14px 18px !important; margin-top: 10px !important; }
    .total-value              { font-size: 28px !important; }
    .total-value span         { font-size: 14px !important; }
    .total-label              { font-size: 11px !important; }
    .total-pax-info           { font-size: 11px !important; }

    .notice                   { padding: 10px 14px !important; margin-top: 12px !important; }
    .notice-text              { font-size: 11px !important; }

    .page-footer              { padding: 8px 20px !important; }
    .footer-text,
    .footer-code              { font-size: 9px !important; }

    /* Evitar corte de elementos */
    .service-item, .field-card, .route-row, .total-block,
    .notice, .obs-box, .pax-table, .roteiro-tag {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .section-title, .sub-group-label {
      break-after: avoid;
      page-break-after: avoid;
    }

    /* Forçar cores de fundo */
    .total-block, .service-icon, .field-card, .roteiro-tag,
    .notice, .pax-table th, .route-point, .page-footer,
    .service-check, .badge-label, .section-title::before,
    .route-dot {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
</style>
</head>
<body>
<div class="screen-wrapper">

<!-- ════════════ PÁGINA 1 ════════════ -->
<div class="page">

  <div class="page-header">
    <div class="logo-block">
      <div class="logo-icon">
        <img src="${LOGO_BASE64}" alt="Logo World Tour" />
      </div>
      <div class="logo-text">
        <div class="company">World Tour Travel</div>
        <div class="doc-label">Comprovante Oficial</div>
        <div class="title">${escapeHtml(tipoDocLabel)} de Passeio<br>${escapeHtml(tipoPasseioLabel)}</div>
      </div>
    </div>
    <div class="doc-badge">
      <div class="badge-label${isVoucher ? ' voucher' : ''}">${escapeHtml(tipoDocLabel)}</div>
      <div class="doc-code">${escapeHtml(codigoDocumento)}</div>
      <div class="doc-date">Emitido em ${emitidoEm}</div>
    </div>
  </div>

  <div class="page-body">

    <!-- PASSAGEIRO -->
    <div class="section">
      <div class="section-title">Passageiro / Contratante</div>
      <div class="info-grid">
        <div class="field-card">
          <div class="field-label">Nome</div>
          <div class="field-value">${escapeHtml(passageiro.nome) || '&#8212;'}</div>
        </div>
        ${passageiro.cpf ? `<div class="field-card">
          <div class="field-label">CPF</div>
          <div class="field-value" style="font-family:'Courier New',monospace;font-size:13px;">${escapeHtml(passageiro.cpf)}</div>
        </div>` : ''}
        ${passageiro.telefone ? `<div class="field-card">
          <div class="field-label">Telefone</div>
          <div class="field-value">${escapeHtml(passageiro.telefone)}</div>
        </div>` : ''}
        ${passageiro.email ? `<div class="field-card">
          <div class="field-label">E-mail</div>
          <div class="field-value" style="font-size:12px;">${escapeHtml(passageiro.email)}</div>
        </div>` : ''}
      </div>
    </div>

    <!-- DETALHES DO PASSEIO -->
    <div class="section">
      <div class="section-title">Detalhes do Passeio</div>
      <div class="info-grid">
        <div class="field-card">
          <div class="field-label">Data e Hor&#225;rio</div>
          <div class="field-value">${formatarDataHora(dados.dataHora)}</div>
        </div>
        ${isPrivativo
          ? `<div class="field-card">
              <div class="field-label">Categoria do Ve&#237;culo</div>
              <div class="field-value">${escapeHtml(dados.categoriaSelecionada?.nome) || '&#8212;'}</div>
            </div>`
          : `<div class="field-card">
              <div class="field-label">Atra&#231;&#227;o</div>
              <div class="field-value">${escapeHtml(dados.atracaoNome) || '&#8212;'}</div>
            </div>`
        }
        ${!isPrivativo && dados.fornecedorNome ? `<div class="field-card">
          <div class="field-label">Fornecedor</div>
          <div class="field-value">${escapeHtml(dados.fornecedorNome)}</div>
        </div>` : ''}
        ${!isPrivativo && dados.tarifaNome ? `<div class="field-card">
          <div class="field-label">Tarif&#225;rio</div>
          <div class="field-value">${escapeHtml(dados.tarifaNome)}</div>
        </div>` : ''}
      </div>
      ${blocoRota}
      ${blocoObsEmbarque}
    </div>

    ${roteiroHtml ? `
    <!-- ROTEIRO -->
    <div class="section">
      <div class="section-title">Roteiro Contratado</div>
      ${roteiroHtml}
    </div>` : ''}

    ${blocoServicos ? `
    <!-- SERVIÇOS -->
    <div class="section">
      <div class="section-title">Servi&#231;os Inclusos</div>
      ${blocoServicos}
    </div>` : ''}

  </div><!-- /page-body -->

  <div class="page-footer">
    <div class="footer-text">Documento gerado eletronicamente &#8212; v&#225;lido sem assinatura</div>
    <div class="footer-code">${escapeHtml(codigoDocumento)} &#183; P&#225;g. 1 / 2</div>
  </div>
</div><!-- /page 1 -->


<!-- ════════════ PÁGINA 2 ════════════ -->
<div class="page">

  <div class="page-header-compact">
    <div class="compact-brand">
      <div class="compact-logo">
        <img src="${LOGO_BASE64}" alt="Logo" />
      </div>
      <div>
        <div class="compact-company">World Tour Travel</div>
        <div class="compact-title">${escapeHtml(tipoDocLabel)} de Passeio ${escapeHtml(tipoPasseioLabel)}</div>
      </div>
    </div>
    <div class="doc-badge">
      <div class="badge-label${isVoucher ? ' voucher' : ''}">${escapeHtml(tipoDocLabel)}</div>
      <div class="doc-code">${escapeHtml(codigoDocumento)}</div>
      <div class="doc-date">${emitidoEm}</div>
    </div>
  </div>

  <div class="page-body">

    <!-- COMPOSIÇÃO DE VALORES -->
    <div class="section">
      <div class="section-title">Composi&#231;&#227;o de Valores</div>

      <table class="pax-table">
        <thead>
          <tr>
            <th>Faixa Et&#225;ria</th>
            <th>Quantidade</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Adulto</td>
            <td>${adultos}</td>
          </tr>
          <tr>
            <td>Crian&#231;a</td>
            <td>${criancas}</td>
          </tr>
          <tr>
            <td>Idoso</td>
            <td>${idosos}</td>
          </tr>
        </tbody>
      </table>

      <div class="total-block">
        <div>
          <div class="total-label">Valor Total do Servi&#231;o</div>
          <div class="total-value"><span>R$</span>${formatarMoeda(previa.valorTotal)}</div>
        </div>
        <div class="total-pax-info">
          <strong>${totalPax} passageiro${totalPax !== 1 ? 's' : ''}</strong>
          ${bkParts.join(' &#183; ')}${isPrivativo && dados.categoriaSelecionada?.nome ? `<br>${escapeHtml(dados.categoriaSelecionada.nome)} privativo` : ''}
        </div>
      </div>
    </div>

    ${blocoPagamento}

    ${avisoHtml}

  </div><!-- /page-body -->

  <div class="page-footer">
    <div class="footer-text">Documento gerado eletronicamente &#8212; v&#225;lido sem assinatura</div>
    <div class="footer-code">${escapeHtml(codigoDocumento)} &#183; P&#225;g. 2 / 2</div>
  </div>
</div><!-- /page 2 -->

</div><!-- /screen-wrapper -->
<script>window.onload = function () { window.print(); };</script>
</body>
</html>`;
}

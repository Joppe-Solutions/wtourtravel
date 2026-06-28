import { isPagamentoPreenchido } from './voucherTemplate';
import { rotuloTipoServico } from '../components/reservas/utils';
import { TIPOS_TRANSFER } from '../pages/reservas/transferTypesConfig';
import { LABEL_STATUS_OPERACIONAL } from '../components/reservas/constants';
import { obterLogoSrc } from './aplicarEmpresaBranding';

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

function formatarData(valor) {
  if (!valor) return '—';
  try {
    return new Date(valor).toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatarHora(valor) {
  if (!valor) return '—';
  try {
    return new Date(valor).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

function formatarDataHora(valor) {
  if (!valor) return '—';
  return `${formatarData(valor)} · ${formatarHora(valor)}`;
}

function gerarCodigoDocumento(prefixo, id) {
  const ano = new Date().getFullYear();
  const idPart = id ? String(id).padStart(5, '0') : String(Date.now()).slice(-5);
  return `${prefixo}-${ano}-${idPart}`;
}

function montarEnderecoCompleto(rota) {
  if (!rota?.endereco) return '—';
  const partes = [rota.endereco, rota.numero, rota.complemento, rota.cidade, rota.estado].filter(Boolean);
  return partes.join(', ');
}

function montarRotasItinerario(rotas, incluiVolta) {
  const legs = [];

  const pickup = rotas?.find((r) => r.grupoRota === 'pickup');
  const dropoff = rotas?.find((r) => r.grupoRota === 'dropoff');
  const paradas = (rotas || [])
    .filter((r) => r.grupoRota === 'stopping_point')
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  if (pickup || dropoff) {
    legs.push({
      key: 'ida',
      titulo: incluiVolta ? 'Ida' : 'Itinerário',
      pickup: montarEnderecoCompleto(pickup),
      dropoff: montarEnderecoCompleto(dropoff),
      paradas: paradas.map((p) => montarEnderecoCompleto(p)),
      horario: pickup?.horarioEmbarque,
    });
  }

  if (incluiVolta) {
    const returnPickup = rotas?.find((r) => r.grupoRota === 'return_pickup');
    const returnDropoff = rotas?.find((r) => r.grupoRota === 'return_dropoff');
    if (returnPickup || returnDropoff) {
      legs.push({
        key: 'volta',
        titulo: 'Volta',
        pickup: montarEnderecoCompleto(returnPickup),
        dropoff: montarEnderecoCompleto(returnDropoff),
        paradas: [],
        horario: returnPickup?.horarioEmbarque,
      });
    }
  }

  return legs;
}

function rotuloVeiculo(veiculo) {
  if (!veiculo) return 'A definir';
  const apelido = veiculo.modelo || veiculo.marca;
  const placa = veiculo.placa ? ` · ${veiculo.placa}` : '';
  return `${apelido || 'Veículo'}${placa}`;
}

function linhaEmpresa(empresa) {
  return [
    empresa?.cnpj ? `CNPJ ${empresa.cnpj}` : null,
    empresa?.telefone,
    empresa?.email,
    empresa?.endereco,
  ].filter(Boolean).join(' · ');
}

export function montarDadosDocumentoTransfer(reserva, previa = null) {
  const rotas = reserva.rotas || [];
  const pickup = rotas.find((r) => r.grupoRota === 'pickup');
  const dropoff = rotas.find((r) => r.grupoRota === 'dropoff');
  const returnPickup = rotas.find((r) => r.grupoRota === 'return_pickup');
  const returnDropoff = rotas.find((r) => r.grupoRota === 'return_dropoff');

  return {
    codigo: reserva.codigo,
    status: reserva.status,
    statusRotulo: LABEL_STATUS_OPERACIONAL[reserva.status] || reserva.status,
    referenciaExterna: reserva.referenciaExterna,
    incluiVolta: reserva.incluiVolta,
    passageiro: reserva.passageiro,
    tipoServicoRotulo: rotuloTipoServico(reserva.tipoServico, TIPOS_TRANSFER),
    motorista: reserva.motorista,
    veiculo: reserva.veiculo,
    operador: reserva.operador,
    parceiro: reserva.parceiroOta?.nome || reserva.parceiro,
    pickup,
    dropoff,
    returnPickup,
    returnDropoff,
    rotasItinerario: montarRotasItinerario(rotas, reserva.incluiVolta),
    numeroVoo: pickup?.numeroVoo,
    companhiaAerea: pickup?.companhiaAerea,
    horarioVoo: pickup?.horarioVoo,
    passageiros: reserva.passageiros,
    bagagens: reserva.bagagens,
    formaPagamento: reserva.formaPagamento,
    modalidadePagamento: reserva.modalidadePagamento,
    valorTotal: reserva.valorTotalCentavos != null ? reserva.valorTotalCentavos / 100 : 0,
    extraItens: reserva.extraItens || [],
    previa,
    observacao: reserva.observacao,
    pedidosEspeciais: reserva.pedidosEspeciais,
    emitidoEm: new Date().toISOString(),
  };
}

function blocoLinha(rotulo, valor) {
  return `<div class="voucher-row"><span>${escapeHtml(rotulo)}</span><strong>${valor}</strong></div>`;
}

function renderItinerario(legs) {
  if (!legs.length) return '<p class="muted">Itinerário não informado.</p>';

  return `<ul class="itinerary">${legs.map((leg) => `
    <li class="itinerary-leg">
      ${legs.length > 1 ? `<span class="leg-title">${escapeHtml(leg.titulo)}</span>` : ''}
      <div class="itinerary-route">
        <div><small>Embarque</small><strong>${escapeHtml(leg.pickup)}</strong></div>
        ${leg.paradas.map((p) => `<div><small>Parada</small><strong>${escapeHtml(p)}</strong></div>`).join('')}
        <div><small>Destino</small><strong>${escapeHtml(leg.dropoff)}</strong></div>
      </div>
      ${leg.horario ? `<p class="itinerary-time">${formatarDataHora(leg.horario)}</p>` : ''}
    </li>
  `).join('')}</ul>`;
}

function abrirHtmlImpressao(html, titulo = 'Documento') {
  const janela = window.open('', '_blank');
  if (janela) {
    janela.document.open();
    janela.document.write(html);
    janela.document.close();
    janela.document.title = titulo;
    return true;
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const popup = window.open(url, '_blank');
  if (popup) {
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    return true;
  }

  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
  return true;
}

export function abrirDocumentoTransfer(dados, id, tipoDocumentoForcado, empresaConfig = null) {
  try {
  const podeSerVoucher = isPagamentoPreenchido(dados);
  const isVoucher = tipoDocumentoForcado === 'voucher'
    ? podeSerVoucher
    : tipoDocumentoForcado === 'orcamento'
      ? false
      : podeSerVoucher;

  const tituloDoc = isVoucher ? 'Voucher' : 'Orçamento';
  const codigoDoc = gerarCodigoDocumento(isVoucher ? 'VCH-T' : 'ORC-T', id);
  const empresa = empresaConfig || {};
  const nomeEmpresa = empresa.nomeEmpresa || 'Sistema de Cadastro';
  const logoSrc = obterLogoSrc(empresa);
  const corPrimaria = empresa.corPrimaria || '#4f46e5';
  const corSecundaria = empresa.corSecundaria || '#312e81';
  const companyLine = linhaEmpresa(empresa);

  const linhasPrevia = (Array.isArray(dados.previa?.linhas) ? dados.previa.linhas : [])
    .filter((l) => l && !l.informativo)
    .map((l) => `<tr><td>${escapeHtml(l.item)}</td><td class="num">R$ ${formatarMoeda(l.valor)}</td></tr>`)
    .join('');

  const extrasHtml = (dados.extraItens || [])
    .map((item) => `<li>${escapeHtml(item.extra?.nome || 'Extra')} × ${item.quantidade} — R$ ${formatarMoeda((item.valorUnitarioCentavos * item.quantidade) / 100)}</li>`)
    .join('');

  const vooLinha = dados.numeroVoo
    ? blocoLinha('Voo', escapeHtml([dados.numeroVoo, dados.companhiaAerea].filter(Boolean).join(' · ')))
    : '';

  const refExterna = dados.referenciaExterna
    ? ` · Ref. ${escapeHtml(dados.referenciaExterna)}`
    : '';

  const motoristaNome = dados.motorista?.nome || 'A definir';
  const motoristaTel = dados.motorista?.telefone
    ? blocoLinha('Contato motorista', escapeHtml(dados.motorista.telefone))
    : '';

  const operadorLinha = dados.operador?.nome
    ? blocoLinha('Operador', escapeHtml(dados.operador.nome))
    : '';

  const parceiroLinha = dados.parceiro
    ? blocoLinha('Parceiro B2B', escapeHtml(dados.parceiro))
    : '';

  const observacoes = [dados.observacao, dados.pedidosEspeciais].filter(Boolean);

  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>${tituloDoc} de Transfer — ${escapeHtml(dados.codigo)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1e293b; margin: 0; padding: 24px; font-size: 13px; }
  .voucher-document { max-width: 820px; margin: 0 auto; }
  .voucher-top { display: flex; justify-content: space-between; gap: 24px; border-bottom: 3px solid ${corPrimaria}; padding-bottom: 20px; margin-bottom: 24px; }
  .voucher-brand { display: flex; gap: 16px; align-items: flex-start; }
  .voucher-logo { max-height: 64px; max-width: 180px; object-fit: contain; }
  .voucher-brand h1 { margin: 0; font-size: 20px; color: ${corSecundaria}; }
  .company-line { margin: 6px 0 0; color: #64748b; font-size: 11px; line-height: 1.5; max-width: 420px; }
  .voucher-meta { text-align: right; }
  .meta-label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
  .voucher-code { display: block; font-size: 22px; color: ${corPrimaria}; margin: 4px 0; }
  .meta-status { margin: 0; color: #475569; }
  .meta-muted { margin: 4px 0 0; font-size: 11px; color: #94a3b8; }
  .voucher-content { display: grid; gap: 16px; }
  .voucher-block { border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; background: #f8fafc; }
  .voucher-block h3 { margin: 0 0 12px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: ${corSecundaria}; }
  .voucher-rows { display: grid; gap: 8px; }
  .voucher-row { display: flex; justify-content: space-between; gap: 16px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 6px; }
  .voucher-row span { color: #64748b; }
  .voucher-row strong { text-align: right; max-width: 60%; }
  .itinerary { list-style: none; margin: 0; padding: 0; }
  .itinerary-leg { padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
  .itinerary-leg:last-child { border-bottom: none; }
  .leg-title { font-weight: bold; color: ${corPrimaria}; display: block; margin-bottom: 8px; }
  .itinerary-route { display: grid; gap: 8px; }
  .itinerary-route small { display: block; font-size: 10px; text-transform: uppercase; color: #94a3b8; }
  .itinerary-time { margin: 8px 0 0; color: #64748b; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
  th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; }
  .num { text-align: right; }
  .total-box { text-align: right; margin-top: 12px; font-size: 18px; font-weight: bold; color: ${corPrimaria}; }
  ul.extras { margin: 0; padding-left: 18px; }
  .notes p { margin: 0 0 8px; color: #475569; }
  .voucher-bottom { margin-top: 28px; padding-top: 16px; border-top: 2px solid ${corPrimaria}; text-align: center; }
  .bottom-message { font-weight: bold; color: ${corSecundaria}; margin: 0 0 8px; }
  .bottom-contact { display: flex; justify-content: center; gap: 24px; flex-wrap: wrap; color: #64748b; font-size: 12px; }
  .muted { color: #94a3b8; }
  @media print { body { padding: 12px; } }
</style></head><body>
<article class="voucher-document">
  <header class="voucher-top">
    <div class="voucher-brand">
      <img src="${logoSrc}" alt="${escapeHtml(nomeEmpresa)}" class="voucher-logo" />
      <div>
        <h1>${escapeHtml(nomeEmpresa)}</h1>
        ${companyLine ? `<p class="company-line">${escapeHtml(companyLine)}</p>` : ''}
      </div>
    </div>
    <div class="voucher-meta">
      <span class="meta-label">${tituloDoc} de Transfer</span>
      <strong class="voucher-code">${escapeHtml(dados.codigo)}</strong>
      <p class="meta-status">${escapeHtml(dados.statusRotulo || '')}${refExterna}</p>
      <p class="meta-muted">Doc. ${codigoDoc} · Emitido em ${formatarDataHora(dados.emitidoEm)}</p>
    </div>
  </header>

  <div class="voucher-content">
    <section class="voucher-block">
      <h3>Passageiro</h3>
      <div class="voucher-rows">
        ${blocoLinha('Nome', escapeHtml(dados.passageiro?.nome || '—'))}
        ${blocoLinha('Telefone', escapeHtml(dados.passageiro?.telefone || '—'))}
        ${blocoLinha('Passageiros', `${dados.passageiros || 1} · ${dados.bagagens || 0} bagagens`)}
      </div>
    </section>

    <section class="voucher-block">
      <h3>Serviço</h3>
      <div class="voucher-rows">
        ${blocoLinha('Tipo', escapeHtml(`${dados.tipoServicoRotulo}${dados.incluiVolta ? ' (ida e volta)' : ''}`))}
        ${dados.pickup?.horarioEmbarque ? blocoLinha('Data e horário', formatarDataHora(dados.pickup.horarioEmbarque)) : ''}
        ${vooLinha}
        ${parceiroLinha}
      </div>
    </section>

    <section class="voucher-block">
      <h3>Itinerário</h3>
      ${renderItinerario(dados.rotasItinerario || [])}
    </section>

    <section class="voucher-block">
      <h3>Operação</h3>
      <div class="voucher-rows">
        ${blocoLinha('Motorista', escapeHtml(motoristaNome))}
        ${motoristaTel}
        ${blocoLinha('Veículo', escapeHtml(rotuloVeiculo(dados.veiculo)))}
        ${operadorLinha}
      </div>
    </section>

    <section class="voucher-block">
      <h3>Pagamento</h3>
      <div class="voucher-rows">
        ${blocoLinha('Total', `R$ ${formatarMoeda(dados.valorTotal)}`)}
        ${dados.formaPagamento ? blocoLinha('Forma', escapeHtml(`${dados.formaPagamento}${dados.modalidadePagamento ? ` (${dados.modalidadePagamento})` : ''}`)) : ''}
      </div>
      ${extrasHtml ? `<div style="margin-top:12px"><strong>Extras</strong><ul class="extras">${extrasHtml}</ul></div>` : ''}
      ${linhasPrevia ? `<table><thead><tr><th>Item</th><th class="num">Valor</th></tr></thead><tbody>${linhasPrevia}</tbody></table>` : ''}
      <div class="total-box">Total: R$ ${formatarMoeda(dados.valorTotal)}</div>
    </section>

    ${observacoes.length ? `<section class="voucher-block"><h3>Observações</h3><div class="notes">${observacoes.map((o) => `<p>${escapeHtml(o)}</p>`).join('')}</div></section>` : ''}
  </div>

  ${isVoucher ? `<footer class="voucher-bottom">
    <p class="bottom-message">Apresente este voucher no embarque.</p>
    <div class="bottom-contact">
      ${empresa.telefone ? `<span>${escapeHtml(empresa.telefone)}</span>` : ''}
      ${empresa.email ? `<span>${escapeHtml(empresa.email)}</span>` : ''}
    </div>
  </footer>` : ''}
</article>
<script>window.onload=function(){window.print();}</script>
</body></html>`;

    abrirHtmlImpressao(html, `${tituloDoc} — ${dados.codigo || ''}`);
  } catch (error) {
    console.error('Erro ao gerar documento de transfer:', error);
    alert(`Erro ao gerar o documento: ${error.message || 'Erro desconhecido'}`);
  }
}

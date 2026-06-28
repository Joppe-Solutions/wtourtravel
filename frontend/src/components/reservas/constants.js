export const ITENS_POR_PAGINA = 10;
/** Endpoint REST do módulo Transfers (/api/transfers). */
export const RECURSO_TRANSFER = 'transfers';
export const INPUT = 'w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all';

export const ABAS_RESERVA = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'proximas', rotulo: 'Próximas' },
  { id: 'rascunhos', rotulo: 'Rascunhos' },
  { id: 'em_andamento', rotulo: 'Em andamento' },
  { id: 'no_show', rotulo: 'No Show' },
  { id: 'concluidas', rotulo: 'Concluídas' },
  { id: 'arquivadas', rotulo: 'Arquivadas' },
];

export const TIPOS_PASSEIO = [
  { valor: 'passeio_privativo', rotulo: 'Passeio privativo' },
  { valor: 'passeio_compartilhado', rotulo: 'Passeio compartilhado' },
];

export const VALORES_TIPOS_PASSEIO = TIPOS_PASSEIO.map((t) => t.valor);

export const ABAS_APROVACAO = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'pendentes', rotulo: 'Pendentes' },
  { id: 'aprovadas', rotulo: 'Aprovadas' },
  { id: 'negadas', rotulo: 'Negadas' },
];

export const LABEL_STATUS_APROVACAO = {
  Pendente: 'Pendente',
  Aprovado: 'Aprovado',
  Negado: 'Negado',
};

export const CORES_STATUS_APROVACAO = {
  Pendente: 'bg-amber-100 text-amber-700',
  Aprovado: 'bg-emerald-100 text-emerald-700',
  Negado: 'bg-rose-100 text-rose-700',
};

export const FORMAS_PAGAMENTO_PASSEIO = [
  'Dinheiro',
  'Cartão de Crédito',
  'Cartão de Débito',
  'PIX',
  'Transferência',
];

export const MODALIDADES_PAGAMENTO_PASSEIO = ['À Vista', 'Parcelado'];

export const ORIGENS_RESERVA = [
  { valor: 'website', rotulo: 'Site' },
  { valor: 'phone', rotulo: 'Telefone' },
  { valor: 'whatsapp', rotulo: 'WhatsApp' },
  { valor: 'email', rotulo: 'E-mail' },
  { valor: 'partner', rotulo: 'Parceiro' },
  { valor: 'other', rotulo: 'Outro' },
];

export const PAGAMENTOS_RESERVA = [
  { valor: 'pix', rotulo: 'PIX' },
  { valor: 'cash', rotulo: 'Dinheiro' },
  { valor: 'credit_card', rotulo: 'Cartão de crédito' },
  { valor: 'debit_card', rotulo: 'Cartão de débito' },
];

export const LABEL_STATUS_OPERACIONAL = {
  draft: 'Rascunho',
  requested: 'Solicitada',
  scheduled: 'Agendada',
  in_progress: 'Em andamento',
  no_show: 'No Show',
  canceled: 'Cancelada',
  archived: 'Arquivada',
  finished: 'Finalizada',
};

export const CORES_STATUS_OPERACIONAL = {
  draft: 'bg-slate-100 text-slate-700',
  requested: 'bg-blue-100 text-blue-700',
  scheduled: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-800',
  no_show: 'bg-orange-100 text-orange-800',
  canceled: 'bg-rose-100 text-rose-700',
  archived: 'bg-gray-100 text-gray-600',
  finished: 'bg-emerald-100 text-emerald-700',
};

export const TRANSICOES_STATUS = {
  draft: ['requested', 'scheduled', 'canceled', 'archived'],
  requested: ['scheduled', 'canceled', 'archived'],
  scheduled: ['in_progress', 'no_show', 'canceled', 'archived', 'finished'],
  in_progress: ['no_show', 'canceled', 'archived', 'finished'],
  no_show: ['archived'],
  canceled: ['archived'],
  archived: ['finished'],
  finished: [],
};

export const LABEL_ACAO_STATUS = {
  requested: 'Solicitar',
  scheduled: 'Agendar',
  in_progress: 'Iniciar (em andamento)',
  no_show: 'Marcar No Show',
  canceled: 'Cancelar',
  archived: 'Arquivar',
  finished: 'Finalizar',
};

export const STATUS_TRANSFER_BLOQUEADO_EDICAO = ['archived', 'canceled', 'finished', 'no_show'];

export const MOTIVOS_NO_SHOW = [
  'Passageiro não compareceu no embarque',
  'Passageiro cancelou em cima da hora',
  'Não localizado no ponto de encontro',
  'Voo atrasado / passageiro não desembarcou',
  'Erro de comunicação ou endereço incorreto',
  'Outro',
];

export const NOVO_CLIENTE_VAZIO = { nome: '', telefone: '', email: '', cpf: '' };

export const ENDERECO_VAZIO = { endereco: '', cidade: '', estado: '', lat: null, lon: null };

const ROTA_VOO_FIELDS = {
  horarioVoo: '',
  numeroVoo: '',
  companhiaAerea: '',
  codigoCompanhia: '',
  numeroVooDigitos: '',
  codigoAeroporto: '',
};

export const ROTAS_VAZIAS = {
  pickup: { ...ENDERECO_VAZIO, horarioEmbarque: '', ...ROTA_VOO_FIELDS },
  dropoff: { ...ENDERECO_VAZIO, horarioEmbarque: '', ...ROTA_VOO_FIELDS },
  returnPickup: { ...ENDERECO_VAZIO, horarioEmbarque: '', ...ROTA_VOO_FIELDS },
  returnDropoff: { ...ENDERECO_VAZIO, horarioEmbarque: '', ...ROTA_VOO_FIELDS },
  paradas: [],
};

export const FORM_TRANSFER_VAZIO = {
  passageiroId: '',
  motoristaId: '',
  veiculoId: '',
  categoriaVeiculoId: '',
  tarifaId: '',
  operadorId: '',
  parceiroId: '',
  tipoServico: 'transfer_in',
  origemReserva: 'website',
  referenciaExterna: '',
  passageiros: '1',
  bagagens: '0',
  tipoPrecificacao: 'fixed',
  valorBase: '',
  valorUnitario: '',
  horasEstimadas: '',
  valorReais: '',
  valorIdaReais: '',
  valorManual: false,
  kmEstimados: '',
  kmVoltaEstimados: '',
  valorVoltaReais: '',
  extrasSelecionados: [],
  shuttleRota: '',
  shuttleHorario: '',
  terminalPorto: '',
  navioCruzeiro: '',
  pedidosEspeciaisTexto: '',
  tipoPagamento: 'pix',
  formaPagamento: '',
  modalidadePagamento: '',
  dataPagamento: '',
  numeroParcelas: '',
  valorParcela: '',
  comprovantePagamento: '',
  statusAprovacao: 'Pendente',
  motivoNegacao: '',
  observacao: '',
  pedidosEspeciais: '',
  ...ROTAS_VAZIAS,
};

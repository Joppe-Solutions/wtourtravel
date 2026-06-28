const API_URL = import.meta.env.DEV
  ? '/world-api'
  : (import.meta.env.VITE_API_URL || `https://${window.location.hostname}:443/world-api`);

function obterToken() {
  return localStorage.getItem('token');
}

function montarCabecalhos() {
  const token = obterToken();
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

// Se a API recusar o token (expirado/inválido), limpa a sessão e volta ao login
function tratarNaoAutorizado(resposta) {
  if (resposta.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '/login';
  }
}

export async function login(loginUsuario, senha) {
  const resposta = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login: loginUsuario, senha }),
  });
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || 'Não foi possível entrar');
  }
  return resposta.json();
}

export async function listar(recurso) {
  const resposta = await fetch(`${API_URL}/${recurso}`, { headers: montarCabecalhos() });
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || dados.detalhes || 'Erro ao carregar dados');
  }
  return dados;
}

export async function buscarPorId(recurso, id) {
  const resposta = await fetch(`${API_URL}/${recurso}/${id}`, { headers: montarCabecalhos() });
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || dados.detalhes || 'Erro ao carregar dados');
  }
  return dados;
}

export async function criar(recurso, dados) {
  const resposta = await fetch(`${API_URL}/${recurso}`, { method: 'POST', headers: montarCabecalhos(), body: JSON.stringify(dados) });
  tratarNaoAutorizado(resposta);
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || 'Erro ao salvar');
  }
  return resposta.json();
}

export async function atualizar(recurso, id, dados) {
  const resposta = await fetch(`${API_URL}/${recurso}/${id}`, { method: 'PUT', headers: montarCabecalhos(), body: JSON.stringify(dados) });
  tratarNaoAutorizado(resposta);
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || 'Erro ao salvar');
  }
  return resposta.json();
}

export async function patchComId(recurso, id, subrecurso, dados) {
  const sufixo = subrecurso ? `/${subrecurso}` : '';
  const resposta = await fetch(`${API_URL}/${recurso}/${id}${sufixo}`, {
    method: 'PATCH',
    headers: montarCabecalhos(),
    body: JSON.stringify(dados),
  });
  tratarNaoAutorizado(resposta);
  const payload = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(payload.erro || 'Erro ao salvar');
    erro.codigo = payload.codigo;
    erro.podeForcar = payload.podeForcar;
    throw erro;
  }
  return payload;
}

export async function buscarMotoristasDisponiveis({ data, hora, reservaId }) {
  const params = new URLSearchParams({ data });
  if (hora) params.set('hora', hora);
  if (reservaId) params.set('reserva_id', String(reservaId));
  const resposta = await fetch(`${API_URL}/motoristas/disponiveis?${params}`, {
    headers: montarCabecalhos(),
  });
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao buscar motoristas disponíveis');
  }
  return dados;
}

export async function listarTurnosMotorista() {
  const resposta = await fetch(`${API_URL}/motoristas/turnos`, { headers: montarCabecalhos() });
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao carregar turnos');
  }
  return dados;
}

export async function buscarDisponibilidadesMotorista(motoristaId, { from, to } = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  const resposta = await fetch(
    `${API_URL}/motoristas/${motoristaId}/disponibilidades${qs ? `?${qs}` : ''}`,
    { headers: montarCabecalhos() },
  );
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao carregar escala');
  }
  return dados;
}

export async function salvarDisponibilidadeMotorista(motoristaId, payload) {
  const resposta = await fetch(`${API_URL}/motoristas/${motoristaId}/disponibilidades`, {
    method: 'PUT',
    headers: montarCabecalhos(),
    body: JSON.stringify(payload),
  });
  tratarNaoAutorizado(resposta);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao salvar escala');
  }
  return dados;
}

export async function excluirDisponibilidadeMotorista(motoristaId, data) {
  const resposta = await fetch(`${API_URL}/motoristas/${motoristaId}/disponibilidades/${data}`, {
    method: 'DELETE',
    headers: montarCabecalhos(),
  });
  tratarNaoAutorizado(resposta);
  if (!resposta.ok && resposta.status !== 204) {
    const dados = await resposta.json().catch(() => ({}));
    throw new Error(dados.erro || 'Erro ao remover escala');
  }
}

export async function excluir(recurso, id) {
  const resposta = await fetch(`${API_URL}/${recurso}/${id}`, { method: 'DELETE', headers: montarCabecalhos() });
  tratarNaoAutorizado(resposta);
}

export async function esqueciSenha(email) {
  const resposta = await fetch(`${API_URL}/auth/esqueci-senha`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || 'Não foi possível processar a solicitação');
  }
  return resposta.json();
}

export async function redefinirSenha(token, novaSenha) {
  const resposta = await fetch(`${API_URL}/auth/redefinir-senha`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, novaSenha }),
  });
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || 'Não foi possível redefinir a senha');
  }
  return resposta.json();
}

export async function buscarBrandingEmpresa() {
  const resposta = await fetch(`${API_URL}/configuracao-empresa/branding`);
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao carregar branding');
  }
  return dados;
}

export async function salvarSingleton(recurso, dados) {
  const resposta = await fetch(`${API_URL}/${recurso}`, {
    method: 'PUT',
    headers: montarCabecalhos(),
    body: JSON.stringify(dados),
  });
  tratarNaoAutorizado(resposta);
  if (!resposta.ok) {
    const erro = await resposta.json();
    throw new Error(erro.erro || erro.detalhes || 'Erro ao salvar');
  }
  return resposta.json();
}

export async function atualizarMonitoramentoCheckpoint(transferId, checkpointId, dados) {
  const resposta = await fetch(
    `${API_URL}/monitoramento/transfers/${transferId}/checkpoints/${checkpointId}`,
    {
      method: 'PUT',
      headers: montarCabecalhos(),
      body: JSON.stringify(dados),
    },
  );
  tratarNaoAutorizado(resposta);
  const payload = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(payload.erro || payload.detalhes || 'Erro ao atualizar checkpoint');
  }
  return payload;
}
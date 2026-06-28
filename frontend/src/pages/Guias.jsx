import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCpfOuPassaporte, maskTelefone } from '../masks';
import { obterIniciais } from '../utils';

const FORM_VAZIO = {
  nome: '', email: '', telefone: '', telefone2: '', cpf: '',
  experiencia: '', idiomas: '', especialidade: '', diferencial: '',
  disponibilidade: '', cidadeAtuacao: '', origem: '', avaliacao: '', bio: '', ativo: true,
  bancoCodigo: '', bancoNome: '', agencia: '', agenciaDigito: '',
  conta: '', contaDigito: '', tipoConta: '',
  pixChave: '', pixTipo: '',
  favorecidoNome: '', favorecidoCpfCnpj: '',
};

export default function Guias() {
  const [guias, setGuias] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);

  // Cada item: { id?: number, horas, valor, removido: bool }
  // - id presente  → veio do banco (existente)
  // - id ausente   → recém adicionado na tela (novo)
  // - removido: true → será ignorado no envio (só afeta os SEM reserva vinculada)
  const [valoresHorario, setValoresHorario] = useState([]);

  const [novoHoras, setNovoHoras] = useState('');
  const [novoValor, setNovoValor] = useState('');
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregarGuias(); }, []);

  async function carregarGuias() {
    const dados = await listar('guias');
    setGuias(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cpf') valorFinal = maskCpfOuPassaporte(value);
    if (name === 'telefone' || name === 'telefone2') valorFinal = maskTelefone(value);
    setForm({ ...form, [name]: valorFinal });
  }

  function handleAdicionarValorHorario() {
    if (!novoHoras || !novoValor) return;
    // Novo valor: sem id (será criado no backend)
    setValoresHorario([...valoresHorario, { horas: novoHoras, valor: novoValor, removido: false }]);
    setNovoHoras('');
    setNovoValor('');
  }

  function handleRemoverValorHorario(indice) {
    setValoresHorario(valoresHorario.map((v, i) => {
      if (i !== indice) return v;
      // Se não tem id (novo, ainda não salvo) → remove do array direto
      if (!v.id) return null;
      // Se tem id (já existe no banco) → marca como removido visualmente,
      // mas NÃO envia para o backend (proteção contra FK com reservas)
      return { ...v, removido: true };
    }).filter(Boolean));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Envia apenas os valores que NÃO estão marcados como removidos
    // e só passa id para os que já existem no banco
    const valoresParaEnviar = valoresHorario
      .filter((v) => !v.removido)
      .map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        horas: v.horas,
        valor: v.valor,
      }));

    const dados = { ...form, valoresHorario: valoresParaEnviar };

    if (editandoId) {
      await atualizar('guias', editandoId, dados);
    } else {
      await criar('guias', dados);
    }
    limparFormulario();
    carregarGuias();
  }

  function handleEditar(g) {
    setForm({
      nome: g.nome,
      email: g.email || '',
      telefone: g.telefone || '',
      telefone2: g.telefone2 || '',
      cpf: g.cpf || '',
      experiencia: g.experiencia || '',
      idiomas: g.idiomas || '',
      especialidade: g.especialidade || '',
      diferencial: g.diferencial || '',
      disponibilidade: g.disponibilidade || '',
      cidadeAtuacao: g.cidadeAtuacao || '',
      origem: g.origem || '',
      avaliacao: g.avaliacao ?? '',
      bio: g.bio || '',
      ativo: g.ativo ?? true,
      bancoCodigo: g.bancoCodigo || '',
      bancoNome: g.bancoNome || '',
      agencia: g.agencia || '',
      agenciaDigito: g.agenciaDigito || '',
      conta: g.conta || '',
      contaDigito: g.contaDigito || '',
      tipoConta: g.tipoConta || '',
      pixChave: g.pixChave || '',
      pixTipo: g.pixTipo || '',
      favorecidoNome: g.favorecidoNome || '',
      favorecidoCpfCnpj: g.favorecidoCpfCnpj || '',
    });

    // ✅ Preserva o id de cada valor para o backend conseguir fazer upsert
    setValoresHorario(
      (g.valoresHorario || []).map((v) => ({
        id: v.id,
        horas: v.horas,
        valor: v.valor,
        removido: false,
      }))
    );

    setEditandoId(g.id);
  }

  async function handleExcluir(id) {
    await excluir('guias', id);
    carregarGuias();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setValoresHorario([]);
    setNovoHoras('');
    setNovoValor('');
    setEditandoId(null);
  }

  // Valores visíveis na tabela do formulário (exclui os marcados como removidos)
  const valoresVisiveis = valoresHorario.filter((v) => !v.removido);

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-map-marked-alt text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Guias</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* ── Linha 1: Nome / E-mail / Telefone / Telefone 2 ── */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone 2</label>
              <input name="telefone2" placeholder="(00) 00000-0000" value={form.telefone2} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Linha 2: CPF / Experiência / Idiomas ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF/Passaporte <span className="text-rose-500">*</span></label>
              <input name="cpf" placeholder="000.000.000-00 ou nº do passaporte" value={form.cpf} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Experiência</label>
              <input name="experiencia" placeholder="Ex: 5 anos" value={form.experiencia} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Idiomas</label>
              <input name="idiomas" placeholder="Ex: Português, Inglês" value={form.idiomas} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Linha 3: Especialidade / Cidade / Origem / Disponibilidade ── */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Especialidade</label>
              <input name="especialidade" value={form.especialidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cidade de atuação</label>
              <input name="cidadeAtuacao" value={form.cidadeAtuacao} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Origem</label>
              <input name="origem" placeholder="Ex: Rio de Janeiro, RJ" value={form.origem} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Disponibilidade <span className="text-rose-500">*</span></label>
              <select name="disponibilidade" value={form.disponibilidade} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Integral">Integral</option>
                <option value="Manhã">Manhã</option>
                <option value="Tarde">Tarde</option>
                <option value="Noite">Noite</option>
                <option value="Fins de semana">Fins de semana</option>
                <option value="Sob consulta">Sob consulta</option>
              </select>
            </div>
          </div>

          {/* ── Linha 4: Avaliação / Ativo ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Avaliação (0 a 5)</label>
              <input name="avaliacao" type="number" min="0" max="5" step="0.1" value={form.avaliacao} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ativo</label>
              <select name="ativo" value={form.ativo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={true}>Sim</option>
                <option value={false}>Não</option>
              </select>
            </div>
          </div>

          {/* ── Valores por Horário ── */}
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Valores por Horário</h3>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Horas</label>
                <input type="number" step="0.5" min="0" placeholder="Ex: 2" value={novoHoras}
                  onChange={(e) => setNovoHoras(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$)</label>
                <input type="number" step="0.01" min="0" placeholder="Ex: 100.00" value={novoValor}
                  onChange={(e) => setNovoValor(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <button type="button" onClick={handleAdicionarValorHorario}
                className="gradient-btn text-white px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2">
                <i className="fas fa-plus"></i> Adicionar
              </button>
            </div>

            {valoresVisiveis.length === 0 ? (
              <p className="text-sm text-slate-400 mt-3">Nenhum valor cadastrado ainda.</p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden mt-4">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b">
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Horas</th>
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Valor</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {valoresVisiveis.map((v, indice) => (
                      <tr key={v.id ?? `novo-${indice}`}>
                        <td className="px-4 py-2 text-slate-700">{v.horas}h</td>
                        <td className="px-4 py-2 text-slate-700">R$ {v.valor}</td>
                        <td className="px-4 py-2 text-right">
                          {/* Valores com reserva vinculada (id existe) mostram aviso ao tentar remover */}
                          <button
                            type="button"
                            onClick={() => handleRemoverValorHorario(valoresHorario.indexOf(v))}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title={v.id ? 'Remover (mantido se houver reserva vinculada)' : 'Remover'}
                          >
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Diferencial / Bio ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Diferencial</label>
              <textarea name="diferencial" rows="3" value={form.diferencial} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
              <textarea name="bio" rows="3" value={form.bio} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
          </div>

          {/* ══ DADOS BANCÁRIOS ══ */}
          <div className="border-t pt-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                <i className="fas fa-university text-sm"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-700">Dados Bancários</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cód. do banco</label>
                <input name="bancoCodigo" placeholder="Ex: 001" value={form.bancoCodigo} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome do banco</label>
                <input name="bancoNome" placeholder="Ex: Banco do Brasil" value={form.bancoNome} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Agência</label>
                <input name="agencia" placeholder="0000" value={form.agencia} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dígito agência</label>
                <input name="agenciaDigito" placeholder="0" value={form.agenciaDigito} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Conta</label>
                <input name="conta" placeholder="00000-0" value={form.conta} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dígito conta</label>
                <input name="contaDigito" placeholder="0" value={form.contaDigito} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de conta</label>
                <select name="tipoConta" value={form.tipoConta} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione</option>
                  <option value="Corrente">Conta Corrente</option>
                  <option value="Poupança">Conta Poupança</option>
                  <option value="Pagamento">Conta de Pagamento</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Favorecido (nome)</label>
                <input name="favorecidoNome" value={form.favorecidoNome} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CPF/CNPJ do favorecido</label>
                <input name="favorecidoCpfCnpj" value={form.favorecidoCpfCnpj} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <i className="fas fa-qrcode text-emerald-500 mr-1"></i> Chave PIX
                </label>
                <input name="pixChave" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                  value={form.pixChave} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-emerald-200 bg-white input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo da chave PIX</label>
                <select name="pixTipo" value={form.pixTipo} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-emerald-200 bg-white input-focus transition-all">
                  <option value="">Selecione</option>
                  <option value="CPF">CPF</option>
                  <option value="CNPJ">CNPJ</option>
                  <option value="Email">E-mail</option>
                  <option value="Telefone">Telefone</option>
                  <option value="Aleatória">Chave aleatória</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button type="submit" className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2">
              <i className="fas fa-save"></i> {editandoId ? 'Salvar alterações' : 'Cadastrar'}
            </button>
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Tabela de listagem ── */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Guias Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {guias.length} {guias.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Especialidade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Disponibilidade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Telefones</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valores/hora</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {guias.map((g) => (
                <tr key={g.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(g.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{g.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{g.especialidade || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{g.disponibilidade || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">
                    <div>{g.telefone || '-'}</div>
                    {g.telefone2 && <div className="text-xs text-slate-400">{g.telefone2}</div>}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {g.valoresHorario && g.valoresHorario.length > 0
                      ? g.valoresHorario.map((v) => `${v.horas}h: R$${v.valor}`).join(', ')
                      : '-'}
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(g)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(g.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

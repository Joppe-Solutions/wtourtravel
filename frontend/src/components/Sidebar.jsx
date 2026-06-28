import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useEmpresaBranding } from '../EmpresaBrandingContext';
import { obterLogoSrc } from '../utils/aplicarEmpresaBranding';

const ITENS_MENU = [
  {
    tipo: 'grupo',
    rotulo: 'Cadastro',
    icone: 'fa-folder-open',
    subitens: [
      { caminho: '/passageiros', rotulo: 'Clientes', icone: 'fa-users' },
      { caminho: '/fornecedores', rotulo: 'Fornecedores', icone: 'fa-truck-loading' },
      { caminho: '/guias', rotulo: 'Guias', icone: 'fa-map-marked-alt' },
      { caminho: '/motoristas', rotulo: 'Motoristas', icone: 'fa-id-card' },
      { caminho: '/restaurantes', rotulo: 'Restaurantes/Bares', icone: 'fa-utensils' },
      { caminho: '/extras', rotulo: 'Extras', icone: 'fa-plus-circle' },
      { caminho: '/parceiros', rotulo: 'Parceiros / OTAs', icone: 'fa-handshake' },
      { caminho: '/atracoes', rotulo: 'Atrações', icone: 'fa-umbrella-beach' },
      { caminho: '/cadastro-itinerarios', rotulo: 'Itinerários', icone: 'fa-route' },
    ],
  },
  {
    tipo: 'grupo',
    rotulo: 'Frotas',
    icone: 'fa-car-side',
    subitens: [
      { caminho: '/veiculos', rotulo: 'Veículos', icone: 'fa-car' },
      { caminho: '/categorias-veiculo', rotulo: 'Categoria de Veículo', icone: 'fa-dollar-sign' },
      { caminho: '/manutencao-veiculo', rotulo: 'Manutenção Veículo', icone: 'fa-tools' },
      { caminho: '/modelos-checklist', rotulo: 'Modelos de Checklist', icone: 'fa-list-check' },
      { caminho: '/checklists-preenchidos', rotulo: 'Checklists Preenchidos', icone: 'fa-clipboard-check' },
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Colaboradores',
    icone: 'fa-user',
    subitens: [
      { caminho: '/funcionarios', rotulo: 'Funcionários', icone: 'fa-user-tie' },
      { caminho: '/cargos', rotulo: 'Cargos', icone: 'fa-briefcase' },
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Reservas',
    icone: 'fa-calendar-check',
    subitens: [
      { tipo: 'link', caminho: '/reservas/transfers', rotulo: 'Transfers', icone: 'fa-shuttle-van' },
      { caminho: '/monitoramento', rotulo: 'Monitoramento', icone: 'fa-satellite-dish' },
      { tipo: 'link', caminho: '/reservas/passeios-privativos', rotulo: 'Passeios Privativos', icone: 'fa-route' },
      { tipo: 'link', caminho: '/reservas/passeios-compartilhados', rotulo: 'Passeios Compartilhados', icone: 'fa-users-cog' },
      { tipo: 'link', caminho: '/reservas/passeios-personalizados', rotulo: 'Passeios Personalizados', icone: 'fa-sliders' },
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Administrativo',
    icone: 'fa-user-tie',
    subitens: [
      { tipo: 'link', caminho: '/gerente', rotulo: 'Painel do Gerente', icone: 'fa-tasks' },
      { caminho: '/tarifas', rotulo: 'Cadastro Tarifário', icone: 'fa-file-invoice-dollar' },
      { caminho: '/impostos', rotulo: 'Taxas/Impostos', icone: 'fa-percentage' },
      { caminho: '/custos-veiculos', rotulo: 'Custos por Veículo', icone: 'fa-car-crash' },
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Financeiro',
    icone: 'fa-money-bill-wave',
    subitens: [
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Compras',
    icone: 'fa-cart-shopping',
    subitens: [
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Estoque',
    icone: 'fa-boxes-stacked',
    subitens: [
    ]
  },
  {
    tipo: 'grupo',
    rotulo: 'Configurações',
    icone: 'fa-users-gear',
    subitens: [
      { caminho: '/configuracoes', rotulo: 'Empresa / Branding', icone: 'fa-building' },
      { caminho: '/usuarios', rotulo: 'Usuários', icone: 'fa-user-shield' },
    ]
  },
];

export default function Sidebar() {
  const [aberto, setAberto] = useState(false);
  const location = useLocation();

  const [gruposAbertos, setGruposAbertos] = useState(() => {
    const inicial = {};
    ITENS_MENU.forEach((item) => {
      if (item.tipo === 'grupo') {
        inicial[item.rotulo] = item.subitens.some((s) => {
          if (s.caminho.startsWith('/reservas')) {
            return location.pathname.startsWith('/reservas');
          }
          return s.caminho === location.pathname;
        });
      }
    });
    return inicial;
  });

  const { usuario, sair } = useAuth();
  const { branding } = useEmpresaBranding();
  const navigate = useNavigate();
  const logoSrc = obterLogoSrc(branding);
  const nomeEmpresa = branding?.nomeEmpresa || 'Sistema de Cadastro';

  function handleSair() {
    sair();
    navigate('/login');
  }

  function alternarGrupo(rotulo) {
    setGruposAbertos((atual) => ({ ...atual, [rotulo]: !atual[rotulo] }));
  }

  return (
    <>
      <div className="no-print md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <img src={logoSrc} alt={nomeEmpresa} className="h-8 object-contain" />
        <button onClick={() => setAberto(true)} className="p-2 text-slate-600">
          <i className="fas fa-bars text-xl"></i>
        </button>
      </div>

      {aberto && (
        <div className="no-print fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setAberto(false)} />
      )}

      <aside
        className={`no-print fixed top-0 left-0 h-screen w-64 bg-white border-r border-slate-200 z-40
        transform transition-transform duration-200 flex flex-col
        ${aberto ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        <div className="p-6 flex flex-col items-center border-b border-slate-100">
          <img src={logoSrc} alt={nomeEmpresa} className="h-14 object-contain mb-2" />
          <p className="text-xs text-slate-400 text-center">{nomeEmpresa}</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ITENS_MENU.map((item) => {
            if (item.tipo === 'link') {
              return (
                <NavLink
                  key={item.caminho}
                  to={item.caminho}
                  onClick={() => setAberto(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'sidebar-link-active' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <i className={`fas ${item.icone} w-5 text-center`}></i> {item.rotulo}
                </NavLink>
              );
            }

            const estaAberto = !!gruposAbertos[item.rotulo];
            return (
              <div key={item.rotulo}>
                <button
                  onClick={() => alternarGrupo(item.rotulo)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <i className={`fas ${item.icone} w-5 text-center`}></i> {item.rotulo}
                  </span>
                  <i className={`fas fa-chevron-down text-xs transition-transform ${estaAberto ? 'rotate-180' : ''}`}></i>
                </button>
                {estaAberto && (
                  <div className="ml-6 mt-1 space-y-1 border-l border-slate-100 pl-3">
                    {item.subitens.map((sub) => (
                      <NavLink
                        key={sub.caminho}
                        to={sub.caminho}
                        onClick={() => setAberto(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                            isActive ? 'sidebar-link-active' : 'text-slate-500 hover:bg-slate-50'
                          }`
                        }
                      >
                        <i className={`fas ${sub.icone} w-4 text-center text-xs`}></i> {sub.rotulo}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 mb-2">
            Logado como <strong className="text-slate-600">{usuario?.nome}</strong>
          </p>
          <button onClick={handleSair}
            className="w-full flex items-center justify-center gap-2 text-sm font-medium text-rose-500 hover:bg-rose-50 rounded-lg py-2 transition-colors">
            <i className="fas fa-sign-out-alt"></i> Sair
          </button>
        </div>
      </aside>
    </>
  );
}

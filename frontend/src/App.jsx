import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { EmpresaBrandingProvider } from './EmpresaBrandingContext';
import ProtectedLayout from './components/ProtectedLayout';
import Login from './pages/Login';
import EsqueciSenha from './pages/EsqueciSenha';
import RedefinirSenha from './pages/RedefinirSenha';
import Passageiros from './pages/Passageiros';
import Fornecedores from './pages/Fornecedores';
import Guias from './pages/Guias';
import Motoristas from './pages/Motoristas';
import Veiculos from './pages/Veiculos';
import Atracoes from './pages/Atracoes';
import RestaurantesBares from './pages/RestaurantesBares';
import PasseiosPrivativos from './pages/PasseiosPrivativos'; // item 3
import Tarifas from './pages/Tarifas';
import Extras from './pages/Extras';
import Parceiros from './pages/Parceiros';
import CategoriasVeiculo from './pages/CategoriasVeiculo';
import ManutencaoVeiculo from './pages/ManutencaoVeiculo';
import Cargos from './pages/Cargos';
import Funcionarios from './pages/Funcionarios';
import Usuarios from './pages/Usuarios';
import Impostos from './pages/Impostos';
import Passeios from './pages/Passeios';
import PasseiosCompartilhados from './pages/PasseiosCompartilhados';
import Transfers from './pages/reservas/Transfers';
import Gerente from './pages/Gerente'; // item 9
import Configuracoes from './pages/configuracoes/Configuracoes';
import Monitoramento from './pages/Monitoramento';
import CadastroItinerarios from './pages/CadastroItinerarios';
import ModelosChecklist from './pages/ModelosChecklist';
import ChecklistsPreenchidos from './pages/ChecklistsPreenchidos';
import PasseiosPersonalizados from './pages/PasseiosPersonalizados';
import CustosVeiculos from './pages/CustosVeiculos';

export default function App() {
  return (
    <AuthProvider>
      <EmpresaBrandingProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/esqueci-senha" element={<EsqueciSenha />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />

          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Passageiros />} />
            <Route path="/passageiros" element={<Passageiros />} />
            <Route path="/fornecedores" element={<Fornecedores />} />
            <Route path="/guias" element={<Guias />} />
            <Route path="/motoristas" element={<Motoristas />} />
            <Route path="/veiculos" element={<Veiculos />} />
            <Route path="/atracoes" element={<Atracoes />} />
            <Route path="/restaurantes" element={<RestaurantesBares />} />
            <Route path="/reservas" element={<Navigate to="/reservas/transfers" replace />} />
            <Route path="/reservas/transfers" element={<Transfers />} />
            <Route path="/reservas/passeios-privativos" element={<PasseiosPrivativos />} />
            <Route path="/reservas/passeios-compartilhados" element={<PasseiosCompartilhados />} />
            <Route path="/reservas/passeios-personalizados" element={<PasseiosPersonalizados />} />
            <Route path="/passeios-privativos" element={<Navigate to="/reservas/passeios-privativos" replace />} />
            <Route path="/passeios-compartilhados" element={<Navigate to="/reservas/passeios-compartilhados" replace />} />
            <Route path="/tarifas" element={<Tarifas />} />
            <Route path="/extras" element={<Extras />} />
            <Route path="/parceiros" element={<Parceiros />} />
            <Route path="/categorias-veiculo" element={<CategoriasVeiculo />} />
            <Route path="/manutencao-veiculo" element={<ManutencaoVeiculo />} />
            <Route path="/cargos" element={<Cargos />} />
            <Route path="/funcionarios" element={<Funcionarios />} />
            <Route path="/usuarios" element={<Usuarios />} />
            <Route path="/impostos" element={<Impostos />} />
            <Route path="/configuracoes" element={<Configuracoes />} />
            <Route path="/passeios" element={<Passeios />} />
            <Route path="/gerente" element={<Gerente />} /> 
            <Route path="/monitoramento" element={<Monitoramento />} />
            <Route path="/cadastro-itinerarios" element={<CadastroItinerarios />} />
            <Route path="/modelos-checklist" element={<ModelosChecklist />} />
            <Route path="/checklists-preenchidos" element={<ChecklistsPreenchidos />} />
            <Route path="/frota" element={<Navigate to="/modelos-checklist" replace />} />
            <Route path="/custos-veiculos" element={<CustosVeiculos />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </EmpresaBrandingProvider>
    </AuthProvider>
  );
}

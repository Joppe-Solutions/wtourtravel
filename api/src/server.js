require('dotenv').config();
const express = require('express');
const cors = require('cors');
const autenticar = require('./middleware/auth');

const authRoutes = require('./routes/auth.routes');
const passageirosRoutes = require('./routes/passageiros.routes');
const fornecedoresRoutes = require('./routes/fornecedores.routes');
const guiasRoutes = require('./routes/guias.routes');
const motoristasRoutes = require('./routes/motoristas.routes');
const veiculosRoutes = require('./routes/veiculos.routes');
const passeiosRoutes = require('./routes/passeios.routes');
const itinerariosRoutes = require('./routes/itinerarios.routes');
const cargosRoutes = require('./routes/cargos.routes');
const funcionariosRoutes = require('./routes/funcionarios.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const tarifasRoutes = require('./routes/tarifas.routes');
const manutencoesRoutes = require('./routes/manutencoes.routes');
const restaurantesRoutes = require('./routes/restaurantes.routes');
const impostosRoutes = require('./routes/impostos.routes');
const reservasRoutes = require('./routes/reservas.routes');
const passeiosCompartilhadosRoutes = require('./routes/passeios-compartilhados.routes');
const categoriasVeiculoRoutes = require('./routes/categorias-veiculo.routes');
const extrasRoutes = require('./routes/extras.routes');
const parceirosRoutes = require('./routes/parceiros.routes');
const transfersRoutes = require('./routes/transfers.routes');
const { router: configuracaoEmpresaRoutes, getBranding } = require('./routes/configuracao-empresa.routes');
const monitoramentoRoutes = require('./routes/monitoramento.routes');
const cadastroItinerariosRoutes = require('./routes/cadastro-itinerarios.routes');
const checklistTemplatesRoutes = require('./routes/checklist-templates.routes');
const vehicleChecklistsRoutes = require('./routes/vehicle-checklists.routes');
const uploadsRoutes = require('./routes/uploads.routes');
const v1Routes = require('./routes/v1');
const passeiosPersonalizadosRoutes = require('./routes/passeiosPersonalizados.routes');
const custosVeiculosRoutes = require('./routes/custos-veiculos.routes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Login fica público — sem ele, ninguém consegue conseguir um token
app.use('/api/auth', authRoutes);
// Branding público para tela de login (logo, cores, favicon)
app.get('/api/configuracao-empresa/branding', getBranding);

// API mobile (app motorista) — namespace /v1 compatível com WTT Driver
app.use('/api/v1', v1Routes);

// Todas as rotas abaixo exigem um token válido (middleware "autenticar")
app.use('/api/passageiros', autenticar, passageirosRoutes);
app.use('/api/fornecedores', autenticar, fornecedoresRoutes);
app.use('/api/guias', autenticar, guiasRoutes);
app.use('/api/motoristas', autenticar, motoristasRoutes);
app.use('/api/veiculos', autenticar, veiculosRoutes);
app.use('/api/passeios', autenticar, passeiosRoutes);
app.use('/api/itinerarios', autenticar, itinerariosRoutes);
app.use('/api/cargos', autenticar, cargosRoutes);
app.use('/api/funcionarios', autenticar, funcionariosRoutes);
app.use('/api/usuarios', autenticar, usuariosRoutes);
app.use('/api/tarifas', autenticar, tarifasRoutes);
app.use('/api/manutencoes', autenticar, manutencoesRoutes);
app.use('/api/restaurantes', autenticar, restaurantesRoutes);
app.use('/api/impostos', autenticar, impostosRoutes);
app.use('/api/reservas', autenticar, reservasRoutes);
app.use('/api/passeios-compartilhados', autenticar, passeiosCompartilhadosRoutes);
app.use('/api/categorias-veiculo', autenticar, categoriasVeiculoRoutes);
app.use('/api/extras', autenticar, extrasRoutes);
app.use('/api/parceiros', autenticar, parceirosRoutes);
app.use('/api/transfers', autenticar, transfersRoutes);
// Alias legado — remover quando não houver mais consumidores externos
app.use('/api/reservas-operacionais', autenticar, transfersRoutes);
app.use('/api/configuracao-empresa', autenticar, configuracaoEmpresaRoutes);
app.use('/api/monitoramento', autenticar, monitoramentoRoutes);
app.use('/api/cadastro-itinerarios', autenticar, cadastroItinerariosRoutes);
app.use('/api/checklist-templates', autenticar, checklistTemplatesRoutes);
app.use('/api/vehicle-checklists', autenticar, vehicleChecklistsRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/passeios-personalizados', autenticar, passeiosPersonalizadosRoutes);
app.use('/api/custos-veiculos', autenticar, custosVeiculosRoutes);

app.get('/', (req, res) => {
  res.json({ mensagem: 'API do sistema de cadastro está funcionando!' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API rodando em http://localhost:${PORT} (rede: http://0.0.0.0:${PORT})`);
});
const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const { mapVehicleChecklist, INCLUDE_VEHICLE_CHECKLIST } = require('../lib/checklist-serializers');

router.get('/', async (req, res) => {
  try {
    const { employee_id: employeeId, motorista_id: motoristaId } = req.query;
    const where = {};
    if (employeeId || motoristaId) {
      where.motoristaId = Number(employeeId || motoristaId);
    }

    const lista = await prisma.vehicleChecklist.findMany({
      where,
      include: INCLUDE_VEHICLE_CHECKLIST,
      orderBy: { id: 'desc' },
    });

    res.json(lista.map(mapVehicleChecklist));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar checklists', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const checklist = await prisma.vehicleChecklist.findUnique({
      where: { id: Number(req.params.id) },
      include: INCLUDE_VEHICLE_CHECKLIST,
    });
    if (!checklist) return res.status(404).json({ erro: 'Checklist não encontrado' });
    res.json(mapVehicleChecklist(checklist));
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar checklist', detalhes: error.message });
  }
});

module.exports = router;

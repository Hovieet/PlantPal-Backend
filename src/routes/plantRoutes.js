import { Router } from 'express';
import { plantDao } from '../dao/plantDao.js';
import { ApiError, validatePlantInput } from '../utils/errors.js';

export const plantRouter = Router();

plantRouter.get('/', (_req, res) => res.json(plantDao.list()));

plantRouter.get('/:id', (req, res) => {
  const plant = plantDao.get(req.params.id);
  if (!plant) throw new ApiError(404, 'PLANT_NOT_FOUND', 'Plant not found');
  res.json(plant);
});

plantRouter.post('/', (req, res) => {
  const data = validatePlantInput(req.body);
  const plant = plantDao.create(data);
  res.status(201).location(`/api/plants/${plant.id}`).json(plant);
});

plantRouter.put('/:id', (req, res) => {
  const data = validatePlantInput(req.body);
  const plant = plantDao.update(req.params.id, data);
  if (!plant) throw new ApiError(404, 'PLANT_NOT_FOUND', 'Plant not found');
  res.json(plant);
});

plantRouter.delete('/:id', (req, res) => {
  if (!plantDao.remove(req.params.id)) throw new ApiError(404, 'PLANT_NOT_FOUND', 'Plant not found');
  res.status(204).end();
});

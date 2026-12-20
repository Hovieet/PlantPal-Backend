import { Router } from 'express';
import { wateringDao } from '../dao/wateringDao.js';
import { plantDao } from '../dao/plantDao.js';
import { todayInPrague } from '../utils/dashboard.js';
import { ApiError, validateWateringInput } from '../utils/errors.js';

export const wateringRouter = Router();

wateringRouter.get('/', (req, res) => {
  const { plantId } = req.query;
  if (plantId !== undefined && (typeof plantId !== 'string' || !plantId)) {
    throw new ApiError(400, 'INVALID_INPUT', 'plantId query parameter must be a non-empty string');
  }
  if (plantId && !plantDao.get(plantId)) {
    throw new ApiError(404, 'PLANT_NOT_FOUND', 'Plant not found');
  }
  res.json(wateringDao.list(plantId));
});

wateringRouter.get('/:id', (req, res) => {
  const record = wateringDao.get(req.params.id);
  if (!record) throw new ApiError(404, 'WATERING_NOT_FOUND', 'Watering record not found');
  res.json(record);
});

wateringRouter.post('/', (req, res) => {
  const data = validateWateringInput(req.body, todayInPrague());
  const record = wateringDao.create(data);
  if (!record) throw new ApiError(404, 'PLANT_NOT_FOUND', 'Referenced plant does not exist');
  res.status(201).location(`/api/waterings/${record.id}`).json(record);
});

wateringRouter.put('/:id', (req, res) => {
  const data = validateWateringInput(req.body, todayInPrague());
  const updated = wateringDao.update(req.params.id, data);
  if (!updated) throw new ApiError(404, 'WATERING_NOT_FOUND', 'Watering record not found');
  if (updated === 'PLANT_NOT_FOUND') {
    throw new ApiError(404, 'PLANT_NOT_FOUND', 'Referenced plant does not exist');
  }
  res.json(updated);
});

wateringRouter.delete('/:id', (req, res) => {
  if (!wateringDao.remove(req.params.id)) {
    throw new ApiError(404, 'WATERING_NOT_FOUND', 'Watering record not found');
  }
  res.status(204).end();
});

import { randomUUID } from 'node:crypto';
import { changeDatabase, readDatabase } from './storage.js';

export const wateringDao = {
  list(plantId = null) {
    const records = readDatabase().waterings;
    const filtered = plantId ? records.filter(record => record.plantId === plantId) : records;
    return [...filtered].sort((a, b) => b.date.localeCompare(a.date));
  },
  get(id) {
    return readDatabase().waterings.find(record => record.id === id) || null;
  },
  create({ plantId, date }) {
    return changeDatabase(db => {
      if (!db.plants.some(plant => plant.id === plantId)) return null;
      const record = { id: randomUUID(), plantId, date };
      db.waterings.push(record);
      return record;
    });
  },
  update(id, { plantId, date }) {
    return changeDatabase(db => {
      const record = db.waterings.find(record => record.id === id);
      if (!record) return null;
      if (!db.plants.some(plant => plant.id === plantId)) return 'PLANT_NOT_FOUND';
      record.plantId = plantId;
      record.date = date;
      return record;
    });
  },
  remove(id) {
    return changeDatabase(db => {
      const index = db.waterings.findIndex(record => record.id === id);
      if (index < 0) return false;
      db.waterings.splice(index, 1);
      return true;
    });
  }
};

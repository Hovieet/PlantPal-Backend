import { randomUUID } from 'node:crypto';
import { changeDatabase, readDatabase } from './storage.js';

export const plantDao = {
  list() {
    return readDatabase().plants;
  },
  get(id) {
    return readDatabase().plants.find(plant => plant.id === id) || null;
  },
  create({ name, wateringInterval }) {
    return changeDatabase(db => {
      const plant = { id: randomUUID(), name, wateringInterval };
      db.plants.push(plant);
      return plant;
    });
  },
  update(id, { name, wateringInterval }) {
    return changeDatabase(db => {
      const plant = db.plants.find(plant => plant.id === id);
      if (!plant) return null;
      plant.name = name;
      plant.wateringInterval = wateringInterval;
      return plant;
    });
  },
  remove(id) {
    return changeDatabase(db => {
      const index = db.plants.findIndex(plant => plant.id === id);
      if (index < 0) return false;
      db.plants.splice(index, 1);
      // Explicit cascading delete protects the 1:N relationship.
      db.waterings = db.waterings.filter(watering => watering.plantId !== id);
      return true;
    });
  }
};

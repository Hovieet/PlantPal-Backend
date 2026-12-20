import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from '../src/app.js';
import { buildDashboard, todayInPrague } from '../src/utils/dashboard.js';

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'plantpal-test-'));
process.env.DB_FILE = path.join(temp, 'db.json');
let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(temp, { recursive: true, force: true });
});

async function call(method, route, body) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}

test('CRUD for both entities, referential integrity, history, dashboard', async () => {
  let response = await call('POST', '/api/plants', { name: 'Monstera', wateringInterval: 7 });
  assert.equal(response.status, 201);
  const plantId = response.data.id;

  response = await call('POST', '/api/waterings', { plantId, date: todayInPrague() });
  assert.equal(response.status, 201);
  const wateringId = response.data.id;

  response = await call('GET', '/api/dashboard');
  assert.equal(response.data.plants.length, 1);
  assert.equal(response.data.plants[0].lastWateringDate, todayInPrague());
  assert.equal(response.data.plants[0].wateringStatus, 'watered');
  assert.ok(response.data.plants[0].nextWateringDate);

  response = await call('GET', `/api/waterings?plantId=${plantId}`);
  assert.equal(response.data.length, 1);

  response = await call('PUT', `/api/plants/${plantId}`, { name: 'Monstera deliciosa', wateringInterval: 10 });
  assert.equal(response.status, 200);
  assert.equal(response.data.wateringInterval, 10);

  response = await call('PUT', `/api/waterings/${wateringId}`, { plantId, date: todayInPrague() });
  assert.equal(response.status, 200);

  response = await call('DELETE', `/api/waterings/${wateringId}`);
  assert.equal(response.status, 204);
  response = await call('GET', '/api/dashboard');
  assert.equal(response.data.plants[0].wateringStatus, 'no_records');

  response = await call('POST', '/api/waterings', { plantId: 'missing', date: todayInPrague() });
  assert.equal(response.status, 404);

  response = await call('POST', '/api/plants', { name: '', wateringInterval: 0 });
  assert.equal(response.status, 400);

  response = await call('DELETE', `/api/plants/${plantId}`);
  assert.equal(response.status, 204);
  response = await call('GET', '/api/plants');
  assert.equal(response.data.length, 0);
});

test('deleting a plant also deletes its watering history', async () => {
  const plant = (await call('POST', '/api/plants', { name: 'Cactus', wateringInterval: 14 })).data;
  await call('POST', '/api/waterings', { plantId: plant.id, date: todayInPrague() });
  const deletion = await call('DELETE', `/api/plants/${plant.id}`);
  assert.equal(deletion.status, 204);
  const history = await call('GET', '/api/waterings');
  assert.equal(history.data.length, 0);
});

test('latest watering + interval determines next date and status', () => {
  const plants = [{ id: 'a', name: 'Fern', wateringInterval: 7 }, { id: 'b', name: 'Cactus', wateringInterval: 14 }];
  const waterings = [{ id: '1', plantId: 'a', date: '2026-01-01' }, { id: '2', plantId: 'a', date: '2026-01-05' }];
  const dashboard = buildDashboard(plants, waterings, '2026-01-12');
  assert.equal(dashboard.plants[0].lastWateringDate, '2026-01-05');
  assert.equal(dashboard.plants[0].nextWateringDate, '2026-01-12');
  assert.equal(dashboard.plants[0].wateringStatus, 'needs_watering');
  assert.equal(dashboard.plants[1].wateringStatus, 'no_records');
});

import { app } from './app.js';
import { readDatabase } from './dao/storage.js';

const port = Number(process.env.PORT) || 3000;
readDatabase();
app.listen(port, () => console.log(`PlantPal API running at http://localhost:${port}`));

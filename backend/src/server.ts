import 'dotenv/config';
import { app } from './app.js';

// Not 5000: on Macs the AirPlay Receiver already listens there.
const port = Number(process.env.PORT) || 5050;
app.listen(port, () => {
  console.log(`Edakkom backend listening on http://localhost:${port}`);
});

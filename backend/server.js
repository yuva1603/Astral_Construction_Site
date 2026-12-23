require('dotenv').config();
const connectDB = require('./config/db');
const createApp = require('./app');
const { getJwtSecret } = require('./config/env');
const { attachLive } = require('./live');

getJwtSecret(); // stop here if the signing key is missing

const port = process.env.PORT || 5000;

// Connect to database (with automatic seeding)
connectDB();

const server = createApp().listen(port, () => {
  console.log(`Nilaveen Estates API running on port ${port}`);
});

attachLive(server);

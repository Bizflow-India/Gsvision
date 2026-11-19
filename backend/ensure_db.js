const { Client } = require('pg');

async function ensureDb() {
  const client = new Client({
    host: 'localhost',
    port: 5433,
    user: 'postgres',
    password: 'Pgsql@9090',
    database: 'postgres'
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL server on port 5433.');

    const res = await client.query("SELECT 1 FROM pg_database WHERE datname='gs_vision_db'");
    if (res.rowCount === 0) {
      console.log("Database 'gs_vision_db' does not exist. Creating it now...");
      await client.query('CREATE DATABASE gs_vision_db');
      console.log("Database 'gs_vision_db' successfully created!");
    } else {
      console.log("Database 'gs_vision_db' already exists.");
    }
  } catch (err) {
    console.error('Error connecting or creating database:', err.message);
  } finally {
    await client.end();
  }
}

ensureDb();

require('dotenv').config();

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const db = process.env.JAWSDB_URL
  ? mysql.createPool({
      uri: process.env.JAWSDB_URL,
      ssl: {
        ca: fs.readFileSync(
          path.join(__dirname, 'certs', 'global-bundle.pem')
        ),
        rejectUnauthorized: true,
      },
      waitForConnections: true,
      connectionLimit: 5,
    })
  : mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      allowPublicKeyRetrieval:
        process.env.DB_HOST === 'localhost',
      waitForConnections: true,
      connectionLimit: 10,
    });

module.exports = db;
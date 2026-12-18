const express = require('express');
const cors = require('cors');

const votersRoutes = require('./routes/votersRoutes');
const candidatesRoutes = require('./routes/candidatesRoutes');
const votesRoutes = require('./routes/votesRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Ruta base
app.get('/', (req, res) => {
  res.json({ message: 'API Sistema de Votaciones funcionando correctamente' });
});

// Rutas de la API
app.use('/voters', votersRoutes);
app.use('/candidates', candidatesRoutes);
app.use('/votes', votesRoutes);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado.' });
});

module.exports = app;

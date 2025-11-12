const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB } = require('./config/database');

// Cargar variables de entorno
dotenv.config();

// Crear app de Express
const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging de requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Rutas
const authRoutes = require('./routes/authRoutes');

app.use('/api/auth', authRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🍰 API de Pier Repostería funcionando correctamente',
    version: '1.0.0'
  });
});

// Ruta de health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date()
  });
});

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada'
  });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Puerto
const PORT = process.env.PORT || 5000;

// Al final del archivo server.js, antes de startServer()
const { verifyEmailConfig } = require('./services/emailService');

async function startServer() {
  try {
    await connectDB();
    
    // PROBAR EMAIL
    console.log('🧪 Probando configuración de email...');
    await verifyEmailConfig();
    
    app.listen(PORT, () => {
      // ... resto del código
    });
  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
}

// Iniciar servidor
async function startServer() {
  try {
    // Conectar a MongoDB
    await connectDB();
    
    // Iniciar servidor Express
    app.listen(PORT, () => {
      console.log('═══════════════════════════════════════════');
      console.log('🍰  PIER REPOSTERÍA - API SERVER');
      console.log('═══════════════════════════════════════════');
      console.log(`🚀  Servidor corriendo en puerto ${PORT}`);
      console.log(`📡  http://localhost:${PORT}`);
      console.log(`🔗  API Base: http://localhost:${PORT}/api`);
      console.log('═══════════════════════════════════════════');
    });
  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
}

// Manejo de cierre graceful
process.on('SIGINT', async () => {
  console.log('\n🔌 Cerrando servidor...');
  const { closeDB } = require('./config/database');
  await closeDB();
  process.exit(0);
});

// Iniciar
startServer();

module.exports = app;
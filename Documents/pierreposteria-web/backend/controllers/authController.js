const { getDB } = require('../config/database');
const Usuario = require('../models/Usuario');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'pierreposteria_secret_key_2025';

// Registrar nuevo usuario
async function register(req, res) {
  try {
    const { nombre, apellido, email, password, telefono, rol } = req.body;

    // Crear instancia de usuario
    const nuevoUsuario = new Usuario({
      nombre,
      apellido,
      email,
      password,
      telefono,
      rol: rol || 'cliente'
    });

    // Validar datos
    const errores = nuevoUsuario.validate();
    if (errores.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Errores de validación',
        errors: errores
      });
    }

    // Verificar si el email ya existe
    const db = await getDB();
    const usuarioExistente = await db.collection('Usuarios').findOne({
      email: email.toLowerCase()
    });

    if (usuarioExistente) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    // Hashear contraseña
    await nuevoUsuario.hashPassword();

    // Guardar en la base de datos
    const resultado = await db.collection('Usuarios').insertOne(nuevoUsuario.toDocument());

    // Generar token JWT
    const token = jwt.sign(
      { userId: resultado.insertedId, email: nuevoUsuario.email, rol: nuevoUsuario.rol },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Respuesta exitosa
    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      user: nuevoUsuario.toJSON(),
      token
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar usuario',
      error: error.message
    });
  }
}

// Iniciar sesión
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos'
      });
    }

    // Buscar usuario
    const db = await getDB();
    const usuarioDoc = await db.collection('Usuarios').findOne({
      email: email.toLowerCase()
    });

    if (!usuarioDoc) {
      return res.status(401).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    // Crear instancia de usuario
    const usuario = new Usuario(usuarioDoc);

    // Verificar si está activo
    if (!usuario.activo) {
      return res.status(403).json({
        success: false,
        message: 'Usuario inactivo. Contacta al administrador.'
      });
    }

    // Comparar contraseña
    const passwordValido = await usuario.comparePassword(password);
    if (!passwordValido) {
      return res.status(401).json({
        success: false,
        message: 'Contraseña incorrecta'
      });
    }

    // Actualizar último acceso
    await db.collection('Usuarios').updateOne(
      { _id: usuario._id },
      { $set: { ultimoAcceso: new Date() } }
    );

    // Generar token JWT
    const token = jwt.sign(
      { userId: usuario._id, email: usuario.email, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Respuesta exitosa
    res.json({
      success: true,
      message: 'Inicio de sesión exitoso',
      user: usuario.toJSON(),
      token
    });

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error al iniciar sesión',
      error: error.message
    });
  }
}

// Obtener usuario actual
async function getProfile(req, res) {
  try {
    const userId = req.user.userId;

    const db = await getDB();
    const usuarioDoc = await db.collection('Usuarios').findOne({
      _id: new require('mongodb').ObjectId(userId)
    });

    if (!usuarioDoc) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const usuario = new Usuario(usuarioDoc);

    res.json({
      success: true,
      user: usuario.toJSON()
    });

  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener perfil',
      error: error.message
    });
  }
}

// Recuperar contraseña (enviar código)
async function requestPasswordReset(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email es requerido'
      });
    }

    const db = await getDB();
    const usuario = await db.collection('Usuarios').findOne({
      email: email.toLowerCase()
    });

    if (!usuario) {
      // Por seguridad, no revelamos si el email existe o no
      return res.json({
        success: true,
        message: 'Si el email existe, recibirás un código de recuperación'
      });
    }

    // Generar código de recuperación (6 dígitos)
    const codigoRecuperacion = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Guardar código en la base de datos (válido por 15 minutos)
    await db.collection('Usuarios').updateOne(
      { email: email.toLowerCase() },
      {
        $set: {
          codigoRecuperacion,
          codigoRecuperacionExpira: new Date(Date.now() + 15 * 60 * 1000)
        }
      }
    );

    // TODO: Enviar email con el código
    // Por ahora solo lo mostramos en consola
    console.log(`Código de recuperación para ${email}: ${codigoRecuperacion}`);

    res.json({
      success: true,
      message: 'Si el email existe, recibirás un código de recuperación',
      // SOLO PARA DESARROLLO - QUITAR EN PRODUCCIÓN
      codigo: codigoRecuperacion
    });

  } catch (error) {
    console.error('Error solicitando recuperación:', error);
    res.status(500).json({
      success: false,
      message: 'Error al solicitar recuperación de contraseña',
      error: error.message
    });
  }
}

// Restablecer contraseña
async function resetPassword(req, res) {
  try {
    const { email, codigo, nuevaPassword } = req.body;

    if (!email || !codigo || !nuevaPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, código y nueva contraseña son requeridos'
      });
    }

    if (nuevaPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    const db = await getDB();
    const usuarioDoc = await db.collection('Usuarios').findOne({
      email: email.toLowerCase(),
      codigoRecuperacion: codigo,
      codigoRecuperacionExpira: { $gt: new Date() }
    });

    if (!usuarioDoc) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido o expirado'
      });
    }

    // Crear instancia para hashear la nueva contraseña
    const usuario = new Usuario({ ...usuarioDoc, password: nuevaPassword });
    await usuario.hashPassword();

    // Actualizar contraseña y limpiar código
    await db.collection('Usuarios').updateOne(
      { email: email.toLowerCase() },
      {
        $set: { password: usuario.password },
        $unset: { codigoRecuperacion: '', codigoRecuperacionExpira: '' }
      }
    );

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente'
    });

  } catch (error) {
    console.error('Error restableciendo contraseña:', error);
    res.status(500).json({
      success: false,
      message: 'Error al restablecer contraseña',
      error: error.message
    });
  }
}

module.exports = {
  register,
  login,
  getProfile,
  requestPasswordReset,
  resetPassword
};
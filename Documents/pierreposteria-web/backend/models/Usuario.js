const { ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

class Usuario {
  constructor(data) {
    this._id = data._id ? new ObjectId(data._id) : new ObjectId();
    this.nombre = data.nombre;
    this.apellido = data.apellido;
    this.email = data.email;
    this.password = data.password;
    this.telefono = data.telefono;
    this.rol = data.rol || 'cliente'; // cliente, empleado, gerencia, direccion_general
    this.activo = data.activo !== undefined ? data.activo : true;
    this.fechaRegistro = data.fechaRegistro || new Date();
    this.ultimoAcceso = data.ultimoAcceso || null;
  }

  // Validar datos del usuario
  validate() {
    const errors = [];

    if (!this.nombre || this.nombre.trim().length < 2) {
      errors.push('El nombre debe tener al menos 2 caracteres');
    }

    if (!this.apellido || this.apellido.trim().length < 2) {
      errors.push('El apellido debe tener al menos 2 caracteres');
    }

    if (!this.email || !this.isValidEmail(this.email)) {
      errors.push('Email inválido');
    }

    if (!this.password || this.password.length < 6) {
      errors.push('La contraseña debe tener al menos 6 caracteres');
    }

    if (!this.telefono || this.telefono.length < 10) {
      errors.push('El teléfono debe tener al menos 10 dígitos');
    }

    const rolesValidos = ['cliente', 'empleado', 'gerencia', 'direccion_general'];
    if (!rolesValidos.includes(this.rol)) {
      errors.push('Rol inválido');
    }

    return errors;
  }

  // Validar formato de email
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Hashear contraseña
  async hashPassword() {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }

  // Comparar contraseña
  async comparePassword(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
  }

  // Convertir a objeto plano (sin password)
  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }

  // Convertir a objeto para base de datos
  toDocument() {
    return {
      _id: this._id,
      nombre: this.nombre,
      apellido: this.apellido,
      email: this.email.toLowerCase(),
      password: this.password,
      telefono: this.telefono,
      rol: this.rol,
      activo: this.activo,
      fechaRegistro: this.fechaRegistro,
      ultimoAcceso: this.ultimoAcceso
    };
  }
}

module.exports = Usuario;
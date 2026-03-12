import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Lock, Camera, Save, Check, Eye, EyeOff, AlertCircle } from 'lucide-react';

const Perfil: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cambiarPassword, setCambiarPassword] = useState(false);

  const [datosUsuario, setDatosUsuario] = useState({
    nombre: 'Pedro',
    apellido: 'Rubio Ángeles',
    email: 'pedro@ejemplo.com',
    telefono: '7711234567',
    avatar: ''
  });

  const [passwordData, setPasswordData] = useState({
    actual: '',
    nueva: '',
    confirmar: ''
  });

  const [errores, setErrores] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section');
            if (sectionId) {
              setVisibleSections((prev) => new Set([...prev, sectionId]));
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll('[data-section]');
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDatosUsuario(prev => ({ ...prev, [name]: value }));
    if (errores[name]) {
      setErrores(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    if (errores[name]) {
      setErrores(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validarFormulario = () => {
    const nuevosErrores: { [key: string]: string } = {};

    if (!datosUsuario.nombre.trim()) {
      nuevosErrores.nombre = 'El nombre es requerido';
    }

    if (!datosUsuario.apellido.trim()) {
      nuevosErrores.apellido = 'El apellido es requerido';
    }

    if (!datosUsuario.email.trim()) {
      nuevosErrores.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datosUsuario.email)) {
      nuevosErrores.email = 'Email inválido';
    }

    if (datosUsuario.telefono && !/^\d{10}$/.test(datosUsuario.telefono.replace(/\s/g, ''))) {
      nuevosErrores.telefono = 'El teléfono debe tener 10 dígitos';
    }

    if (cambiarPassword) {
      if (!passwordData.actual) {
        nuevosErrores.actual = 'Ingresa tu contraseña actual';
      }
      if (!passwordData.nueva) {
        nuevosErrores.nueva = 'Ingresa la nueva contraseña';
      } else if (passwordData.nueva.length < 8) {
        nuevosErrores.nueva = 'Mínimo 8 caracteres';
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(passwordData.nueva)) {
        nuevosErrores.nueva = 'Debe incluir mayúscula, minúscula, número y símbolo';
      }
      if (passwordData.nueva !== passwordData.confirmar) {
        nuevosErrores.confirmar = 'Las contraseñas no coinciden';
      }
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleGuardar = async () => {
    if (!validarFormulario()) return;

    setGuardando(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setGuardando(false);
    setEditando(false);
    setCambiarPassword(false);
    setPasswordData({ actual: '', nueva: '', confirmar: '' });
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 3000);
  };

  const getInitials = (nombre: string) => {
    return nombre
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <User size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold">Mi Perfil</h1>
              <p className="text-pier-arena">Administra tu información personal</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contenido */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 pb-16">
        {guardadoExitoso && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3 animate-fadeIn">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white">
              <Check size={20} />
            </div>
            <p className="text-green-700 font-semibold">
              ¡Tus datos se han actualizado correctamente!
            </p>
          </div>
        )}

        <div 
          data-section="perfil"
          className={`bg-white rounded-3xl shadow-xl overflow-hidden transition-all duration-700 ${
            visibleSections.has('perfil') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {/* Avatar y nombre */}
          <div className="bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 p-8 text-center">
            <div className="relative inline-block">
              <div className="w-32 h-32 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-xl mx-auto">
                {datosUsuario.avatar ? (
                  <img src={datosUsuario.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                ) : (
                  getInitials(`${datosUsuario.nombre} ${datosUsuario.apellido}`)
                )}
              </div>
              {editando && (
                <button className="absolute bottom-0 right-0 w-10 h-10 bg-pier-dorado rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform">
                  <Camera size={20} />
                </button>
              )}
            </div>
            <h2 className="text-2xl font-bold text-pier-verde-oscuro mt-4">
              {datosUsuario.nombre} {datosUsuario.apellido}
            </h2>
            <p className="text-gray-500">{datosUsuario.email}</p>
          </div>

          {/* Formulario */}
          <div className="p-8">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold text-pier-verde-oscuro">Información Personal</h3>
              {!editando ? (
                <button
                  onClick={() => setEditando(true)}
                  className="px-6 py-2 bg-pier-verde/10 text-pier-verde rounded-full font-semibold hover:bg-pier-verde/20 transition-colors"
                >
                  Editar
                </button>
              ) : (
                <button
                  onClick={() => {
                    setEditando(false);
                    setCambiarPassword(false);
                    setErrores({});
                  }}
                  className="px-6 py-2 bg-gray-100 text-gray-600 rounded-full font-semibold hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
              )}
            </div>

            <div className="space-y-6">
              {/* Nombre */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <User size={16} className="inline mr-2" />
                  Nombre
                </label>
                <input
                  type="text"
                  name="nombre"
                  value={datosUsuario.nombre}
                  onChange={handleChange}
                  disabled={!editando}
                  className={`w-full px-4 py-3 border-2 rounded-lg transition-all ${
                    editando
                      ? 'border-gray-200 focus:outline-none focus:border-pier-verde'
                      : 'border-transparent bg-gray-50 text-gray-600'
                  } ${errores.nombre ? 'border-red-400' : ''}`}
                />
                {errores.nombre && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errores.nombre}
                  </p>
                )}
              </div>

              {/* Apellido */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <User size={16} className="inline mr-2" />
                  Apellido
                </label>
                <input
                  type="text"
                  name="apellido"
                  value={datosUsuario.apellido}
                  onChange={handleChange}
                  disabled={!editando}
                  className={`w-full px-4 py-3 border-2 rounded-lg transition-all ${
                    editando
                      ? 'border-gray-200 focus:outline-none focus:border-pier-verde'
                      : 'border-transparent bg-gray-50 text-gray-600'
                  } ${errores.apellido ? 'border-red-400' : ''}`}
                />
                {errores.apellido && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errores.apellido}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Mail size={16} className="inline mr-2" />
                  Correo electrónico
                </label>
                <input
                  type="email"
                  name="email"
                  value={datosUsuario.email}
                  onChange={handleChange}
                  disabled={!editando}
                  className={`w-full px-4 py-3 border-2 rounded-lg transition-all ${
                    editando
                      ? 'border-gray-200 focus:outline-none focus:border-pier-verde'
                      : 'border-transparent bg-gray-50 text-gray-600'
                  } ${errores.email ? 'border-red-400' : ''}`}
                />
                {errores.email && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errores.email}
                  </p>
                )}
              </div>

              {/* Teléfono */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Phone size={16} className="inline mr-2" />
                  Teléfono
                </label>
                <input
                  type="tel"
                  name="telefono"
                  value={datosUsuario.telefono}
                  onChange={handleChange}
                  disabled={!editando}
                  placeholder="771 123 4567"
                  className={`w-full px-4 py-3 border-2 rounded-lg transition-all ${
                    editando
                      ? 'border-gray-200 focus:outline-none focus:border-pier-verde'
                      : 'border-transparent bg-gray-50 text-gray-600'
                  } ${errores.telefono ? 'border-red-400' : ''}`}
                />
                {errores.telefono && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errores.telefono}
                  </p>
                )}
              </div>

              {/* Cambiar contraseña */}
              {editando && (
                <div className="border-t border-gray-200 pt-6">
                  <button
                    onClick={() => setCambiarPassword(!cambiarPassword)}
                    className="flex items-center gap-2 text-pier-verde font-semibold hover:text-pier-verde-oscuro transition-colors"
                  >
                    <Lock size={18} />
                    {cambiarPassword ? 'Cancelar cambio de contraseña' : 'Cambiar contraseña'}
                  </button>

                  {cambiarPassword && (
                    <div className="mt-6 space-y-4 bg-pier-arena/30 rounded-xl p-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Contraseña actual
                        </label>
                        <div className="relative">
                          <input
                            type={mostrarPassword ? 'text' : 'password'}
                            name="actual"
                            value={passwordData.actual}
                            onChange={handlePasswordChange}
                            className={`w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde ${
                              errores.actual ? 'border-red-400' : ''
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setMostrarPassword(!mostrarPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {mostrarPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                          </button>
                        </div>
                        {errores.actual && (
                          <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                            <AlertCircle size={14} /> {errores.actual}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Nueva contraseña
                        </label>
                        <input
                          type={mostrarPassword ? 'text' : 'password'}
                          name="nueva"
                          value={passwordData.nueva}
                          onChange={handlePasswordChange}
                          className={`w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde ${
                            errores.nueva ? 'border-red-400' : ''
                          }`}
                        />
                        {errores.nueva && (
                          <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                            <AlertCircle size={14} /> {errores.nueva}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          Mínimo 8 caracteres, incluir mayúscula, minúscula, número y símbolo
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Confirmar nueva contraseña
                        </label>
                        <input
                          type={mostrarPassword ? 'text' : 'password'}
                          name="confirmar"
                          value={passwordData.confirmar}
                          onChange={handlePasswordChange}
                          className={`w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde ${
                            errores.confirmar ? 'border-red-400' : ''
                          }`}
                        />
                        {errores.confirmar && (
                          <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                            <AlertCircle size={14} /> {errores.confirmar}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {editando && (
                <button
                  onClick={handleGuardar}
                  disabled={guardando}
                  className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  {guardando ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save size={20} />
                      Guardar Cambios
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default Perfil;
import { useState, useEffect } from 'react';
import { User, Mail, Phone, Lock, Camera, Save, Check, Eye, EyeOff, AlertCircle, Shield, Calendar, Mic, Copy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Perfil = () => {
  const { user } = useAuth();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cambiarPassword, setCambiarPassword] = useState(false);

  const [datosUsuario, setDatosUsuario] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    avatar: ''
  });

  const [passwordData, setPasswordData] = useState({ actual: '', nueva: '', confirmar: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});

  const [subiendoAvatar, setSubiendoAvatar] = useState(false);

  // Vinculación con Alexa (código de un solo uso)
  const [codigoAlexa, setCodigoAlexa] = useState<string | null>(null);
  const [segundosAlexa, setSegundosAlexa] = useState(0);
  const [generandoAlexa, setGenerandoAlexa] = useState(false);
  const [errorAlexa, setErrorAlexa] = useState('');
  const [codigoCopiado, setCodigoCopiado] = useState(false);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const subirAvatar = async (file: File) => {
    setSubiendoAvatar(true);
    try {
      const formData = new FormData();
      formData.append('imagen', file);
      formData.append('tipo', 'perfil');
      const res = await fetch(`${API_URL}/api/upload/imagen`, {
        method: 'POST', headers: { 'Authorization': `Bearer ${getToken()}` }, body: formData
      });
      const data = await res.json();
      if (data.success) {
        const avatarUrl = data.imagen.url;
        setDatosUsuario(prev => ({ ...prev, avatar: avatarUrl }));
        const resUpdate = await fetch(`${API_URL}/api/usuarios/perfil/actualizar`, {
          method: 'PUT', headers: authHeaders(),
          body: JSON.stringify({ avatar_url: avatarUrl })
        });
        const updateData = await resUpdate.json();
        if (updateData.success) {
          const stored = localStorage.getItem('pierreposteria_current_user');
          if (stored) {
            const parsed = JSON.parse(stored);
            localStorage.setItem('pierreposteria_current_user', JSON.stringify({ ...parsed, avatar_url: avatarUrl }));
          }
          setGuardadoExitoso(true);
          setTimeout(() => setGuardadoExitoso(false), 3000);
        }
      }
    } catch {
      setErrores({ general: 'Error al subir avatar' });
    } finally { setSubiendoAvatar(false); }
  };

  // Cuenta regresiva del código de Alexa (expira en 5 minutos)
  useEffect(() => {
    if (!codigoAlexa) return;
    const timer = setInterval(() => {
      setSegundosAlexa(prev => {
        if (prev <= 1) {
          setCodigoAlexa(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [codigoAlexa]);

  const generarCodigoAlexa = async () => {
    setGenerandoAlexa(true);
    setErrorAlexa('');
    setCodigoCopiado(false);
    try {
      const res = await fetch(`${API_URL}/api/auth/alexa/generar-codigo`, {
        method: 'POST',
        headers: authHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setCodigoAlexa(data.codigo);
        setSegundosAlexa(data.expira_en_segundos || 300);
      } else {
        setErrorAlexa(data.message || 'No se pudo generar el código');
      }
    } catch {
      setErrorAlexa('Error de conexión, intenta de nuevo');
    } finally {
      setGenerandoAlexa(false);
    }
  };

  const copiarCodigoAlexa = async () => {
    if (!codigoAlexa) return;
    try {
      await navigator.clipboard.writeText(codigoAlexa);
      setCodigoCopiado(true);
      setTimeout(() => setCodigoCopiado(false), 2000);
    } catch {
      setErrorAlexa('No se pudo copiar el código');
    }
  };

  const formatoTiempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // Cargar datos del usuario autenticado
useEffect(() => {
    if (user) {
      setDatosUsuario({
        nombre: user.nombre || '',
        apellido: user.apellido || '',
        email: user.email || '',
        telefono: user.telefono || '',
        avatar: user.avatar_url || ''
      });
    }
  }, [user]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDatosUsuario(prev => ({ ...prev, [name]: value }));
    if (errores[name]) setErrores(prev => ({ ...prev, [name]: '' }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    if (errores[name]) setErrores(prev => ({ ...prev, [name]: '' }));
  };

  const validarFormulario = () => {
    const nuevosErrores: Record<string, string> = {};
    if (!datosUsuario.nombre.trim()) nuevosErrores.nombre = 'El nombre es requerido';
    if (!datosUsuario.apellido.trim()) nuevosErrores.apellido = 'El apellido es requerido';
    if (!datosUsuario.email.trim()) nuevosErrores.email = 'El email es requerido';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datosUsuario.email)) nuevosErrores.email = 'Email inválido';
    if (datosUsuario.telefono && !/^\d{10}$/.test(datosUsuario.telefono.replace(/\s/g, ''))) nuevosErrores.telefono = 'El teléfono debe tener 10 dígitos';
    if (cambiarPassword) {
      if (!passwordData.actual) nuevosErrores.actual = 'Ingresa tu contraseña actual';
      if (!passwordData.nueva) nuevosErrores.nueva = 'Ingresa la nueva contraseña';
      else if (passwordData.nueva.length < 6) nuevosErrores.nueva = 'Mínimo 6 caracteres';
      else if (!/[a-zA-Z]/.test(passwordData.nueva) || !/\d/.test(passwordData.nueva)) nuevosErrores.nueva = 'Debe incluir letras y números';
      if (passwordData.nueva !== passwordData.confirmar) nuevosErrores.confirmar = 'Las contraseñas no coinciden';
    }
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleGuardar = async () => {
    if (!validarFormulario()) return;
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/perfil/actualizar`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ nombre: datosUsuario.nombre, apellido: datosUsuario.apellido, telefono: datosUsuario.telefono })
      });
      const data = await res.json();
      if (data.success) {
        // Actualizar localStorage con datos nuevos
        const stored = localStorage.getItem('pierreposteria_current_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          localStorage.setItem('pierreposteria_current_user', JSON.stringify({ ...parsed, ...data.user }));
        }
        setEditando(false);
        setCambiarPassword(false);
        setPasswordData({ actual: '', nueva: '', confirmar: '' });
        setGuardadoExitoso(true);
        setTimeout(() => setGuardadoExitoso(false), 3000);
      } else {
        setErrores({ general: data.message || 'Error al guardar' });
      }
    } catch {
      setErrores({ general: 'Error de conexión' });
    } finally { setGuardando(false); }
  };

  const getInitials = (nombre: string) => nombre.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-8 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center backdrop-blur-sm"><User size={28} className="text-white" /></div>
            <div><h1 className="text-3xl md:text-4xl font-heading font-bold">Mi Perfil</h1><p className="text-pier-arena/80 text-sm">Administra tu información personal y seguridad</p></div>
          </div>
        </div>
      </section>

      <section className="py-8 -mt-24 relative z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {guardadoExitoso && (
            <div className="mb-6 flex items-center gap-3 bg-green-50 border border-green-200 text-green-800 px-5 py-3 rounded-xl"><Check size={18} className="text-green-600" /><p className="text-sm font-medium">Perfil actualizado correctamente</p></div>
          )}
          {errores.general && (
            <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-200 text-red-800 px-5 py-3 rounded-xl"><AlertCircle size={18} /><p className="text-sm font-medium">{errores.general}</p></div>
          )}

          <div data-section="perfil" className={`bg-white rounded-3xl shadow-2xl overflow-hidden transition-all duration-700 ${visibleSections.has('perfil') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            {/* Avatar + Info principal */}
            <div className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro p-8 flex flex-col items-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-5 left-10 w-32 h-32 bg-pier-dorado rounded-full blur-3xl" />
                <div className="absolute bottom-5 right-10 w-40 h-40 bg-pier-dorado-claro rounded-full blur-3xl" />
              </div>
              <div className="relative">
                <div className="w-32 h-32 bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-2xl ring-4 ring-white/20">
                  {datosUsuario.avatar ? <img src={datosUsuario.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" /> : getInitials(`${datosUsuario.nombre} ${datosUsuario.apellido}`)}
                </div>
                {editando && (
                  <label className="absolute bottom-1 right-1 w-10 h-10 bg-white text-pier-verde rounded-full flex items-center justify-center shadow-lg hover:bg-pier-arena transition-colors cursor-pointer">
                    {subiendoAvatar ? <div className="w-4 h-4 border-2 border-pier-verde border-t-transparent rounded-full animate-spin"></div> : <Camera size={18} />}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={subiendoAvatar}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) subirAvatar(f); }} />
                  </label>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white mt-4 relative">{datosUsuario.nombre} {datosUsuario.apellido}</h2>
              <p className="text-pier-arena/70 text-sm relative">{datosUsuario.email}</p>
              <div className="flex items-center gap-4 mt-4 relative">
                <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-white/80">
                  <Shield size={12} /> Cliente verificado
                </div>
                <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-white/80">
                  <Calendar size={12} /> Desde {new Date(user?.created_at || Date.now()).getFullYear()}
                </div>
              </div>
            </div>

            {/* Formulario */}
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-pier-verde-oscuro">Información Personal</h3>
                {!editando && <button onClick={() => setEditando(true)} className="text-pier-verde hover:text-pier-verde-oscuro font-semibold text-sm transition-colors">Editar</button>}
              </div>

              <div className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5"><User size={14} className="inline mr-1" />Nombre</label>
                    <input type="text" name="nombre" value={datosUsuario.nombre} onChange={handleChange} disabled={!editando}
                      className={`w-full px-4 py-3 border-2 rounded-xl transition-all ${editando ? errores.nombre ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde' : 'border-transparent bg-gray-50'} focus:outline-none`} />
                    {errores.nombre && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.nombre}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5"><User size={14} className="inline mr-1" />Apellido</label>
                    <input type="text" name="apellido" value={datosUsuario.apellido} onChange={handleChange} disabled={!editando}
                      className={`w-full px-4 py-3 border-2 rounded-xl transition-all ${editando ? errores.apellido ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde' : 'border-transparent bg-gray-50'} focus:outline-none`} />
                    {errores.apellido && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.apellido}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5"><Mail size={14} className="inline mr-1" />Email</label>
                  <input type="email" name="email" value={datosUsuario.email} disabled
                    className="w-full px-4 py-3 border-2 border-transparent bg-gray-50 rounded-xl text-gray-500 focus:outline-none cursor-not-allowed" />
                  <p className="text-xs text-gray-400 mt-1">El email no se puede cambiar</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5"><Phone size={14} className="inline mr-1" />Teléfono</label>
                  <input type="tel" name="telefono" value={datosUsuario.telefono} onChange={handleChange} disabled={!editando} maxLength={10}
                    className={`w-full px-4 py-3 border-2 rounded-xl transition-all ${editando ? errores.telefono ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde' : 'border-transparent bg-gray-50'} focus:outline-none`} />
                  {errores.telefono && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.telefono}</p>}
                </div>

                {/* Cambiar contraseña */}
                {editando && (
                  <div className="border-t border-gray-200 pt-5">
                    <button onClick={() => setCambiarPassword(!cambiarPassword)} className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro font-semibold text-sm transition-colors">
                      <Lock size={16} /> {cambiarPassword ? 'Cancelar cambio de contraseña' : 'Cambiar contraseña'}
                    </button>

                    {cambiarPassword && (
                      <div className="space-y-4 mt-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Contraseña actual</label>
                          <div className="relative">
                            <input type={mostrarPassword ? 'text' : 'password'} name="actual" value={passwordData.actual} onChange={handlePasswordChange}
                              className={`w-full px-4 py-3 border-2 rounded-xl pr-12 focus:outline-none transition-all ${errores.actual ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} />
                            <button type="button" onClick={() => setMostrarPassword(!mostrarPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                              {mostrarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          {errores.actual && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.actual}</p>}
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nueva contraseña</label>
                          <input type="password" name="nueva" value={passwordData.nueva} onChange={handlePasswordChange}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all ${errores.nueva ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} />
                          {errores.nueva && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.nueva}</p>}
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirmar nueva contraseña</label>
                          <input type="password" name="confirmar" value={passwordData.confirmar} onChange={handlePasswordChange}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all ${errores.confirmar ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} />
                          {errores.confirmar && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{errores.confirmar}</p>}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Botones */}
              {editando && (
                <div className="flex gap-4 mt-8">
                  <button onClick={() => { setEditando(false); setCambiarPassword(false); setErrores({}); setPasswordData({ actual: '', nueva: '', confirmar: '' }); }}
                    className="flex-1 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 transition-all">Cancelar</button>
                  <button onClick={handleGuardar} disabled={guardando}
                    className="flex-1 py-3 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {guardando ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Guardando...</> : <><Save size={18} /> Guardar Cambios</>}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Vinculación con Alexa */}
          <div data-section="alexa" className={`mt-8 bg-white rounded-3xl shadow-2xl overflow-hidden transition-all duration-700 ${visibleSections.has('alexa') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-11 h-11 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center">
                  <Mic size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-pier-verde-oscuro">Vincular con Alexa</h3>
                  <p className="text-sm text-gray-500">Consulta tus pedidos y agrega al carrito por voz</p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mt-4">
                Genera un código de un solo uso (expira en 5 minutos) y dile a tu Alexa:{' '}
                <span className="font-semibold text-pier-verde-oscuro">"Alexa, abre pier asistente"</span> y luego{' '}
                <span className="font-semibold text-pier-verde-oscuro">"vincula mi cuenta con el código..."</span>
              </p>

              {errorAlexa && (
                <div className="mt-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl">
                  <AlertCircle size={16} /><p className="text-sm">{errorAlexa}</p>
                </div>
              )}

              {codigoAlexa ? (
                <div className="mt-5 bg-pier-arena/40 border-2 border-pier-verde/20 rounded-2xl p-6 flex flex-col items-center">
                  <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">Tu código de vinculación</p>
                  <div className="flex items-center gap-3 mt-2">
                    <p className="text-5xl font-bold text-pier-verde-oscuro tracking-[0.3em]">{codigoAlexa}</p>
                    <button onClick={copiarCodigoAlexa} title="Copiar código"
                      className="w-10 h-10 rounded-xl border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:border-pier-verde hover:text-pier-verde transition-colors">
                      {codigoCopiado ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mt-3">
                    Expira en <span className="font-bold text-pier-verde-oscuro">{formatoTiempo(segundosAlexa)}</span> · un solo uso
                  </p>
                  <p className="text-sm text-gray-600 mt-2 text-center">
                    Dile: <span className="italic">"vincula mi cuenta con el código {codigoAlexa.split('').join(' ')}"</span>
                  </p>
                </div>
              ) : (
                <button onClick={generarCodigoAlexa} disabled={generandoAlexa}
                  className="mt-5 w-full py-3 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {generandoAlexa
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Generando...</>
                    : <><Mic size={18} /> Generar código de vinculación</>}
                </button>
              )}

              <p className="text-xs text-gray-400 mt-4">
                Para desvincular, dile a tu Alexa: "cierra sesión". Tu cuenta se desconecta de ese dispositivo al instante.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Perfil;
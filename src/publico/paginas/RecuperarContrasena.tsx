import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, Lock, Eye, EyeOff, RefreshCw, Clock, AlertCircle } from 'lucide-react';
import authService from '../../services/authService';

type Step = 'request' | 'verify' | 'newpassword' | 'success';

export default function RecuperarContrasena() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Temporizadores
  const [codeExpiresAt, setCodeExpiresAt] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('5:00');
  const [canResend, setCanResend] = useState(true);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Validación de contraseña
  const validatePassword = (password: string): { isValid: boolean; message: string } => {
    if (password.length < 6) {
      return { isValid: false, message: 'La contraseña debe tener al menos 6 caracteres' };
    }
    
    // Validación simple: al menos una letra y un número
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    if (!hasLetter || !hasNumber) {
      return { isValid: false, message: 'La contraseña debe contener letras y números' };
    }
    
    return { isValid: true, message: '' };
  };

  // Temporizador de expiración del código (15 minutos para recuperación)
  useEffect(() => {
    if (!codeExpiresAt) return;

    const interval = setInterval(() => {
      const now = new Date();
      const diff = codeExpiresAt.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining('Código expirado');
        clearInterval(interval);
        return;
      }

      const minutes = Math.floor(diff / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining(
        `${minutes}:${seconds.toString().padStart(2, '0')}`
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [codeExpiresAt]);

  // Cooldown para reenviar código (60 segundos)
  useEffect(() => {
    if (resendCooldown <= 0) {
      setCanResend(true);
      return;
    }

    const interval = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Paso 1: Solicitar código
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.requestPasswordReset(email);
      
      if (response.success) {
        setStep('verify');
        setError('');
        // Establecer tiempo de expiración (15 minutos)
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 15);
        setCodeExpiresAt(expiresAt);
      } else {
        setError(response.message || 'Error al enviar el código');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar el código de recuperación');
    } finally {
      setLoading(false);
    }
  };

  // Paso 2: Verificar código
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (codigo.length !== 6) {
      setError('El código debe tener 6 dígitos');
      return;
    }
    // Pasar al paso de nueva contraseña
    setStep('newpassword');
    setError('');
  };

  // Paso 3: Restablecer contraseña
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const passwordValidation = validatePassword(nuevaPassword);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.message);
      return;
    }

    setLoading(true);

    try {
      const response = await authService.resetPassword(email, codigo, nuevaPassword);

      if (response.success) {
        setStep('success');
        setError('');
      } else {
        setError(response.message || 'Código inválido o expirado');
        setStep('verify');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restablecer contraseña');
      setStep('verify');
    } finally {
      setLoading(false);
    }
  };

  // Reenviar código
  const handleResendCode = async () => {
    if (!canResend) return;

    setError('');
    setLoading(true);
    setCanResend(false);

    try {
      const response = await authService.requestPasswordReset(email);
      
      if (response.success) {
        // Reiniciar cooldown de 60 segundos
        setResendCooldown(60);
        // Actualizar tiempo de expiración (15 minutos)
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 15);
        setCodeExpiresAt(expiresAt);
      } else {
        setError(response.message || 'Error al reenviar código');
        setCanResend(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al reenviar código');
      setCanResend(true);
    } finally {
      setLoading(false);
    }
  };

  // El mismo título en los cuatro pasos (React 19 lo lleva al <head>)
  const titulo = <title>Recuperar contraseña · Pier Repostería</title>;

  // Pantalla de éxito
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4">{titulo}
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              ¡Contraseña Actualizada!
            </h2>
            
            <p className="text-gray-600 mb-8">
              Tu contraseña ha sido restablecida exitosamente. Ahora puedes iniciar sesión con tu nueva contraseña.
            </p>

            <button
              onClick={() => navigate('/login')}
              className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition"
            >
              Ir al Inicio de Sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de verificación de código (Paso 2)
  if (step === 'verify') {
    const isExpired = timeRemaining === 'Código expirado';

    return (
      <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4">{titulo}
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg">
              <Mail className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Verificar Código</h1>
            <p className="text-gray-600">
              Ingresa el código enviado a<br />
              <span className="font-semibold">{email}</span>
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className={`mb-6 p-4 rounded-lg border ${isExpired ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center gap-2">
                <Clock className={`h-5 w-5 ${isExpired ? 'text-red-600' : 'text-amber-600'}`} />
                <div className="flex-1">
                  <p className={`text-sm font-medium ${isExpired ? 'text-red-800' : 'text-amber-800'}`}>
                    {isExpired ? 'Código expirado' : 'Tiempo restante'}
                  </p>
                  {!isExpired && <p className="text-xl text-amber-600 font-mono font-bold">{timeRemaining}</p>}
                </div>
              </div>
              {isExpired && <p className="text-xs text-red-700 mt-2">Por favor, solicita un nuevo código</p>}
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" /><p>{error}</p>
              </div>
            )}

            <form onSubmit={handleVerifyCode} className="space-y-6">
              <div>
                <label htmlFor="codigo" className="block text-sm font-medium text-gray-700 mb-2">Código de Recuperación</label>
                <input id="codigo" name="codigo" type="text" required maxLength={6} value={codigo}
                  onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                  className="block w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-bold tracking-widest focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                  placeholder="000000" disabled={isExpired} />
                <p className="mt-2 text-xs text-gray-500 text-center">Código de 6 dígitos válido por 15 minutos</p>
              </div>

              <button type="submit" disabled={codigo.length !== 6 || isExpired}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed">
                <CheckCircle className="h-5 w-5" /> Verificar Código
              </button>
            </form>

            <div className="mt-6">
              <button type="button" onClick={handleResendCode} disabled={!canResend || loading}
                className="w-full flex items-center justify-center gap-2 text-pier-verde hover:text-pier-verde-oscuro font-medium transition disabled:opacity-50 disabled:cursor-not-allowed">
                {loading && !canResend ? (<><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-pier-verde"></div>Reenviando...</>)
                : !canResend ? (<><Clock className="h-4 w-4" />Reenviar en {resendCooldown}s</>)
                : (<><RefreshCw className="h-4 w-4" />¿No recibiste el código? Reenviar</>)}
              </button>
            </div>

            <div className="mt-6 text-center">
              <button type="button" onClick={() => setStep('request')} className="text-sm text-gray-600 hover:text-gray-900 transition">← Cambiar email</button>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800"><strong>Revisa tu bandeja de spam</strong> si no ves el email. El código expira en 15 minutos.</p>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de nueva contraseña (Paso 3)
  if (step === 'newpassword') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4">{titulo}
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg">
              <Lock className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Nueva Contraseña</h1>
            <p className="text-gray-600">Establece tu nueva contraseña</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" /><p>{error}</p>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-6">
              <div>
                <label htmlFor="nuevaPassword" className="block text-sm font-medium text-gray-700 mb-2">Nueva Contraseña</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Lock className="h-5 w-5 text-gray-400" /></div>
                  <input id="nuevaPassword" name="nuevaPassword" type={showPassword ? 'text' : 'password'} required value={nuevaPassword}
                    onChange={(e) => setNuevaPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="••••••" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    {showPassword ? <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" /> : <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">Mínimo 6 caracteres, debe incluir letras y números</p>
              </div>

              <div>
                <label htmlFor="confirmarPassword" className="block text-sm font-medium text-gray-700 mb-2">Confirmar Nueva Contraseña</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Lock className="h-5 w-5 text-gray-400" /></div>
                  <input id="confirmarPassword" name="confirmarPassword" type={showConfirmPassword ? 'text' : 'password'} required value={confirmarPassword}
                    onChange={(e) => setConfirmarPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="••••••" />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    {showConfirmPassword ? <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" /> : <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (<><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>Restableciendo...</>)
                : (<><CheckCircle className="h-5 w-5" />Restablecer Contraseña</>)}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button type="button" onClick={() => setStep('verify')} className="text-sm text-gray-600 hover:text-gray-900 transition">← Volver al código</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de solicitud de código
  return (
    <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4">{titulo}
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg">
            <span className="text-3xl">🔐</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Recuperar Contraseña</h1>
          <p className="text-gray-600">Te enviaremos un código a tu email</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleRequestCode} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Correo Electrónico
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                  placeholder="correo@ejemplo.com"
                />
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Ingresa el email asociado a tu cuenta
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Enviando...
                </>
              ) : (
                'Enviar Código de Recuperación'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-pier-verde hover:text-pier-verde-oscuro font-medium transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio de sesión
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
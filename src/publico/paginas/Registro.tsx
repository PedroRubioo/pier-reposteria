import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, Eye, EyeOff, UserPlus, CheckCircle, RefreshCw, Clock, AlertCircle } from 'lucide-react';
import authService from '../../services/authService';

export default function Registro() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState<'register' | 'verify'>('register');
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    password: '',
    confirmPassword: ''
  });
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  
  // Checkboxes de términos
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  
  // Temporizadores
  const [codeExpiresAt, setCodeExpiresAt] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('24:00:00');
  const [canResend, setCanResend] = useState(true);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Validación de contraseña
  const validatePassword = (password: string): { isValid: boolean; message: string } => {
    if (password.length < 6) {
      return { isValid: false, message: 'La contraseña debe tener al menos 6 caracteres' };
    }
    
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    if (!hasLetter || !hasNumber) {
      return { isValid: false, message: 'La contraseña debe contener letras y números' };
    }
    
    return { isValid: true, message: '' };
  };

  // Temporizador de expiración del código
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

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining(
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [codeExpiresAt]);

  // Cooldown para reenviar código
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!acceptTerms) {
      setError('Debes aceptar los Términos y Condiciones para continuar');
      return;
    }

    if (!acceptPrivacy) {
      setError('Debes aceptar la Política de Privacidad para continuar');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.message);
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register({
        nombre: formData.nombre,
        apellido: formData.apellido,
        email: formData.email,
        telefono: formData.telefono,
        password: formData.password,
        rol: 'cliente'
      });

      if (response.success) {
        setSuccessMessage('¡Registro exitoso! Te enviamos un código de verificación a tu email.');
        setStep('verify');
        setError('');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        setCodeExpiresAt(expiresAt);
      } else {
        setError(response.message || 'Error al registrar usuario. El email puede estar en uso.');
      }
    } catch (err: any) {
      setError(err.message || 'Error al registrar usuario. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.verifyEmail({
        email: formData.email,
        codigo: verificationCode
      });

      if (response.success && response.token && response.user) {
        localStorage.setItem('pierreposteria_token', response.token);
        localStorage.setItem('pierreposteria_current_user', JSON.stringify(response.user));
        navigate('/cliente/dashboard');
      } else {
        setError(response.message || 'Código de verificación inválido o expirado');
      }
    } catch (err: any) {
      setError(err.message || 'Error al verificar email. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;
    
    setError('');
    setSuccessMessage('');
    setResendLoading(true);
    setCanResend(false);

    try {
      const response = await authService.resendVerificationCode(formData.email);
      
      if (response.success) {
        setSuccessMessage('Código reenviado exitosamente. Revisa tu email.');
        setResendCooldown(60);
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        setCodeExpiresAt(expiresAt);
      } else {
        setError(response.message || 'Error al reenviar código');
        setCanResend(true);
      }
    } catch (err: any) {
      setError(err.message || 'Error al reenviar código');
      setCanResend(true);
    } finally {
      setResendLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Función para manejar registro con Google
  const handleGoogleRegister = () => {
    // Verificar checkboxes antes de permitir registro con Google
    if (!acceptTerms || !acceptPrivacy) {
      setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar');
      return;
    }
    
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    window.location.href = `${backendUrl}/api/auth/google`;
  };

  // Pantalla de verificación
  if (step === 'verify') {
    const isExpired = timeRemaining === 'Código expirado';
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg">
              <Mail className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Verifica tu Email</h1>
            <p className="text-gray-600">
              Enviamos un código de 6 dígitos a<br />
              <span className="font-semibold">{formData.email}</span>
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            {successMessage && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm flex items-start gap-2">
                <CheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p>{successMessage}</p>
              </div>
            )}

            <div className={`mb-6 p-4 rounded-lg border ${
              isExpired 
                ? 'bg-red-50 border-red-200' 
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-center gap-2">
                <Clock className={`h-5 w-5 ${isExpired ? 'text-red-600' : 'text-blue-600'}`} />
                <div className="flex-1">
                  <p className={`text-sm font-medium ${isExpired ? 'text-red-800' : 'text-blue-800'}`}>
                    {isExpired ? 'Código expirado' : 'Tiempo restante'}
                  </p>
                  {!isExpired && (
                    <p className="text-xs text-blue-600 font-mono font-bold">{timeRemaining}</p>
                  )}
                </div>
              </div>
              {isExpired && (
                <p className="text-xs text-red-700 mt-2">
                  Por favor, solicita un nuevo código
                </p>
              )}
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 mb-2">
                  Código de Verificación
                </label>
                <input
                  id="verificationCode"
                  name="verificationCode"
                  type="text"
                  required
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  className="block w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-bold tracking-widest focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                  placeholder="000000"
                  disabled={isExpired}
                />
                <p className="mt-2 text-xs text-gray-500 text-center">
                  Ingresa el código de 6 dígitos que recibiste por email
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || verificationCode.length !== 6 || isExpired}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Verificando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Verificar Email
                  </>
                )}
              </button>
            </form>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={!canResend || resendLoading}
                className="w-full flex items-center justify-center gap-2 text-pier-verde hover:text-pier-verde-oscuro font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resendLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-pier-verde"></div>
                    Reenviando...
                  </>
                ) : !canResend ? (
                  <>
                    <Clock className="h-4 w-4" />
                    Reenviar en {resendCooldown}s
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    ¿No recibiste el código? Reenviar
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setStep('register')}
                className="text-sm text-gray-600 hover:text-gray-900 transition"
              >
                ← Cambiar email
              </button>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              <strong>Revisa tu bandeja de spam</strong> si no ves el email.
              El código es válido por 24 horas.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de registro
  return (
    <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg">
            <span className="text-3xl">🍰</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pier Repostería</h1>
          <p className="text-gray-600">Únete a Pier Repostería</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2">
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    required
                    minLength={2}
                    value={formData.nombre}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="Juan"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="apellido" className="block text-sm font-medium text-gray-700 mb-2">
                  Apellido
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="apellido"
                    name="apellido"
                    type="text"
                    required
                    minLength={2}
                    value={formData.apellido}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="Pérez"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    value={formData.email}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="correo@ejemplo.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="telefono" className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    required
                    minLength={10}
                    value={formData.telefono}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Mínimo 6 caracteres, debe incluir letras y números
                </p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
                    placeholder="••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Checkboxes de Términos y Políticas */}
            <div className="space-y-4 pt-4 border-t border-gray-200">
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="acceptTerms"
                    name="acceptTerms"
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="w-4 h-4 text-pier-verde border-gray-300 rounded focus:ring-pier-verde focus:ring-2 cursor-pointer"
                  />
                </div>
                <div className="ml-3">
                  <label htmlFor="acceptTerms" className="text-sm text-gray-700 cursor-pointer">
                    He leído y acepto los{' '}
                    <Link
                      to="/terminos"
                      target="_blank"
                      className="font-medium text-pier-verde hover:text-pier-verde-oscuro underline"
                    >
                      Términos y Condiciones
                    </Link>
                    {' '}<span className="text-red-500">*</span>
                  </label>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="acceptPrivacy"
                    name="acceptPrivacy"
                    type="checkbox"
                    checked={acceptPrivacy}
                    onChange={(e) => setAcceptPrivacy(e.target.checked)}
                    className="w-4 h-4 text-pier-verde border-gray-300 rounded focus:ring-pier-verde focus:ring-2 cursor-pointer"
                  />
                </div>
                <div className="ml-3">
                  <label htmlFor="acceptPrivacy" className="text-sm text-gray-700 cursor-pointer">
                    Acepto la{' '}
                    <Link
                      to="/privacidad"
                      target="_blank"
                      className="font-medium text-pier-verde hover:text-pier-verde-oscuro underline"
                    >
                      Política de Privacidad
                    </Link>
                    {' '}<span className="text-red-500">*</span>
                  </label>
                </div>
              </div>

              <p className="text-xs text-gray-500 italic">
                * Campos obligatorios
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || !acceptTerms || !acceptPrivacy}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Creando cuenta...
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  Crear Cuenta
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">O regístrate con</span>
            </div>
          </div>

          {/* Botón de Google */}
          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={!acceptTerms || !acceptPrivacy}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-300 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {(!acceptTerms || !acceptPrivacy) ? (
              'Acepta los términos para continuar con Google'
            ) : (
              'Continuar con Google'
            )}
          </button>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              ¿Ya tienes una cuenta?{' '}
              <Link
                to="/login"
                className="font-medium text-pier-verde hover:text-pier-verde-oscuro transition"
              >
                Inicia sesión aquí
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User, Mail, Lock, Phone, Eye, EyeOff, UserPlus, CheckCircle, RefreshCw, Clock, AlertCircle, type LucideIcon } from 'lucide-react';
import { LazyMotion, domAnimation, m, type TargetAndTransition } from 'framer-motion';
import { BorderBeam } from '../../components/UI/login/border-beam';
import { Ripple } from '../../components/UI/login/ripple';
import authService from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

interface AnimatedInputProps {
  id: string;
  name: string;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  icon: LucideIcon;
  whileFocus?: TargetAndTransition;
  disabled?: boolean;
}

interface PasswordInputProps {
  id: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  showPassword: boolean;
  onToggle: () => void;
  required?: boolean;
  whileFocus?: TargetAndTransition;
  buttonHover?: TargetAndTransition;
  buttonTap?: TargetAndTransition;
  helperText?: string;
}

interface CheckboxFieldProps {
  id: string;
  name: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  label: string;
  linkTo: string;
  linkText: string;
}

// ✅ OPTIMIZACIÓN: Componente de input memoizado para evitar re-renders
const AnimatedInput = memo(({
  id,
  name,
  type,
  value,
  onChange,
  placeholder,
  required = false,
  minLength,
  maxLength,
  icon: Icon,
  whileFocus,
  disabled = false
}: AnimatedInputProps) => (
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
      <Icon className="h-5 w-5 text-gray-400" />
    </div>
    <m.input
      id={id}
      name={name}
      type={type}
      required={required}
      minLength={minLength}
      maxLength={maxLength}
      value={value}
      onChange={onChange}
      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
      placeholder={placeholder}
      whileFocus={whileFocus}
      disabled={disabled}
    />
  </div>
));
AnimatedInput.displayName = 'AnimatedInput';

// ✅ OPTIMIZACIÓN: Componente de input con botón toggle memoizado
const PasswordInput = memo(({ 
  id, 
  name, 
  value, 
  onChange, 
  placeholder, 
  showPassword,
  onToggle,
  required = false,
  whileFocus,
  buttonHover,
  buttonTap,
  helperText
}: PasswordInputProps) => (
  <div>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Lock className="h-5 w-5 text-gray-400" />
      </div>
      <m.input
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        required={required}
        value={value}
        onChange={onChange}
        className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
        placeholder={placeholder}
        whileFocus={whileFocus}
      />
      <m.button
        type="button"
        onClick={onToggle}
        className="absolute inset-y-0 right-0 pr-3 flex items-center"
        whileHover={buttonHover}
        whileTap={buttonTap}
      >
        {showPassword ? (
          <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
        ) : (
          <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
        )}
      </m.button>
    </div>
    {helperText && (
      <p className="mt-1 text-xs text-gray-500">{helperText}</p>
    )}
  </div>
));
PasswordInput.displayName = 'PasswordInput';

// ✅ OPTIMIZACIÓN: Componente de checkbox memoizado
const AnimatedCheckbox = memo(({ 
  id, 
  name, 
  checked, 
  onChange, 
  label,
  linkTo,
  linkText
}: CheckboxFieldProps) => (
  <m.div 
    className="flex items-start"
    whileHover={{ x: 2 }}
    transition={{ duration: 0.2 }}
  >
    <div className="flex items-center h-5">
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-4 h-4 text-pier-verde border-gray-300 rounded focus:ring-pier-verde focus:ring-2 cursor-pointer"
      />
    </div>
    <div className="ml-3">
      <label htmlFor={id} className="text-sm text-gray-700 cursor-pointer">
        {label}{' '}
        <Link
          to={linkTo}
          target="_blank"
          className="font-medium text-pier-verde hover:text-pier-verde-oscuro underline"
        >
          {linkText}
        </Link>
        {' '}<span className="text-red-500">*</span>
      </label>
    </div>
  </m.div>
));
AnimatedCheckbox.displayName = 'AnimatedCheckbox';

function Registro() {
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();
  const location = useLocation();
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

  // Si viene del login con needsVerification, ir directo a verificación
  useEffect(() => {
    const state = location.state as { email?: string; resend?: boolean } | null;
    if (state?.resend && state?.email) {
      setFormData(prev => ({ ...prev, email: state.email || '' }));
      setStep('verify');
      setSuccessMessage('Ingresa el código de verificación que te enviamos por email.');
      // Reenviar código automáticamente
      authService.resendVerificationCode(state.email).then(res => {
        if (res.success) {
          setSuccessMessage('Código reenviado. Revisa tu bandeja de entrada.');
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 24);
          setCodeExpiresAt(expiresAt);
        }
      });
    }
  }, [location.state]);
  
  // Checkboxes de términos
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  
  // Temporizadores
  const [codeExpiresAt, setCodeExpiresAt] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('24:00:00');
  const [canResend, setCanResend] = useState(true);
  const [resendCooldown, setResendCooldown] = useState(0);

  // ✅ OPTIMIZACIÓN: Variantes de animación memoizadas
  const animationVariants = useMemo(() => ({
    container: {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.5 }
    },
    header: {
      initial: { opacity: 0, y: -20 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.5, delay: 0.1 }
    },
    card: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: { duration: 0.5, delay: 0.2 }
    },
    fadeIn: (delay: number) => ({
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { duration: 0.5, delay }
    }),
    slideIn: (delay: number) => ({
      initial: { opacity: 0, x: -20 },
      animate: { opacity: 1, x: 0 },
      transition: { duration: 0.5, delay }
    }),
    errorMessage: {
      initial: { opacity: 0, x: -20 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 20 },
      transition: { duration: 0.3 }
    }
  }), []);

  // ✅ OPTIMIZACIÓN: Configuraciones de hover/tap memoizadas
  const hoverScale = useMemo(() => ({ scale: 1.1, rotate: 5 }), []);
  const tapScale = useMemo(() => ({ scale: 0.95 }), []);
  const inputFocusScale = useMemo(() => ({ scale: 1.01 }), []);
  const buttonHover = useMemo(() => ({ scale: 1.1 }), []);
  const buttonTap = useMemo(() => ({ scale: 0.9 }), []);

  // ✅ OPTIMIZACIÓN: Validación de contraseña memoizada
  const validatePassword = useCallback((password: string): { isValid: boolean; message: string } => {
    if (password.length < 6) {
      return { isValid: false, message: 'La contraseña debe tener al menos 6 caracteres' };
    }
    
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    if (!hasLetter || !hasNumber) {
      return { isValid: false, message: 'La contraseña debe contener letras y números' };
    }
    
    return { isValid: true, message: '' };
  }, []);

  // ✅ OPTIMIZACIÓN: Handler de cambio de inputs memoizado
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // ✅ OPTIMIZACIÓN: Toggles de contraseña memoizados
  const toggleShowPassword = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  const toggleShowConfirmPassword = useCallback(() => {
    setShowConfirmPassword(prev => !prev);
  }, []);

  // ✅ OPTIMIZACIÓN: Handlers de checkboxes memoizados
  const handleAcceptTermsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAcceptTerms(e.target.checked);
  }, []);

  const handleAcceptPrivacyChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAcceptPrivacy(e.target.checked);
  }, []);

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

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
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
        const errores = response.errors?.length ? response.errors.join('. ') : '';
        setError(errores || response.message || 'Error al registrar usuario. El email puede estar en uso.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar usuario. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [acceptTerms, acceptPrivacy, formData, validatePassword]);

  const handleVerify = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.verifyEmail({
        email: formData.email,
        codigo: verificationCode
      });

      if (response.success && response.token && response.user) {
        // Por el contexto: si solo se escribiera en localStorage, la ruta
        // protegida del dashboard no vería la sesión y mandaría a /login
        iniciarSesion(response.token, response.user);
        setSuccessMessage('¡Cuenta verificada exitosamente! Redirigiendo...');
        setError('');
        setTimeout(() => navigate('/cliente/dashboard'), 1500);
      } else {
        setError(response.message || 'Código de verificación inválido o expirado');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al verificar email. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [formData.email, verificationCode, navigate, iniciarSesion]);

  const handleResendCode = useCallback(async () => {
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al reenviar código');
      setCanResend(true);
    } finally {
      setResendLoading(false);
    }
  }, [canResend, formData.email]);

  // ✅ OPTIMIZACIÓN: Handler de Google Register memoizado
  const handleGoogleRegister = useCallback(() => {
    if (!acceptTerms || !acceptPrivacy) {
      setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar');
      return;
    }
    // Google es una navegación a otro origen que el service worker no
    // atiende: sin red, la app mostraría la página de error del navegador
    if (!navigator.onLine) {
      setError('Sin conexión a internet. Para iniciar sesión con Google necesitas conexión.');
      return;
    }

    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    window.location.href = `${backendUrl}/api/auth/google`;
  }, [acceptTerms, acceptPrivacy]);

  // Pantalla de verificación
  if (step === 'verify') {
    const isExpired = timeRemaining === 'Código expirado';
    
    return (
      <LazyMotion features={domAnimation} strict>
        <div className="relative min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4 overflow-hidden">
          <title>Verifica tu correo · Pier Repostería</title>
          {/* Ripple de fondo */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <Ripple 
              mainCircleSize={500}
              mainCircleOpacity={0.55}
              numCircles={10}
            />
          </div>

          <m.div 
            className="relative z-10 w-full max-w-md"
            {...animationVariants.container}
          >
          <m.div 
            className="text-center mb-8"
            {...animationVariants.header}
          >
            <m.div 
              className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg"
              whileHover={hoverScale}
              whileTap={tapScale}
            >
              <Mail className="h-8 w-8 text-white" />
            </m.div>
            <m.h1 
              className="text-3xl font-bold text-gray-900 mb-2"
              {...animationVariants.fadeIn(0.2)}
            >
              Verifica tu Email
            </m.h1>
            <m.p 
              className="text-gray-600"
              {...animationVariants.fadeIn(0.3)}
            >
              Enviamos un código de 6 dígitos a<br />
              <span className="font-semibold">{formData.email}</span>
            </m.p>
          </m.div>

          <m.div 
            className="relative bg-white rounded-2xl shadow-xl p-8 overflow-visible"
            {...animationVariants.card}
          >
            {/* BorderBeam animado - Dorado */}
            <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
              <BorderBeam
                size={300}
                duration={12}
                delay={0}
                borderWidth={3}
                anchor={90}
                className="[--color-from:#d4a574] [--color-to:transparent]"
              />
            </div>
            
            {/* BorderBeam animado - Verde */}
            <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
              <BorderBeam
                size={300}
                duration={12}
                delay={6}
                borderWidth={2}
                anchor={90}
                className="[--color-from:#6b7c3e] [--color-to:transparent]"
              />
            </div>

            {successMessage && (
              <m.div 
                className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm flex items-start gap-2"
                {...animationVariants.errorMessage}
              >
                <CheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p>{successMessage}</p>
              </m.div>
            )}

            <m.div 
              className={`mb-6 p-4 rounded-lg border ${
                isExpired 
                  ? 'bg-red-50 border-red-200' 
                  : 'bg-blue-50 border-blue-200'
              }`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.3 }}
            >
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
            </m.div>

            {error && (
              <m.div 
                className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2"
                {...animationVariants.errorMessage}
              >
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p>{error}</p>
              </m.div>
            )}

            <form onSubmit={handleVerify} className="space-y-6">
              <m.div
                {...animationVariants.slideIn(0.4)}
              >
                <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 mb-2">
                  Código de Verificación
                </label>
                <m.input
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
                  whileFocus={inputFocusScale}
                />
                <p className="mt-2 text-xs text-gray-500 text-center">
                  Ingresa el código de 6 dígitos que recibiste por email
                </p>
              </m.div>

              <m.button
                type="submit"
                disabled={loading || verificationCode.length !== 6 || isExpired}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                {...animationVariants.slideIn(0.5)}
                whileHover={loading ? undefined : { scale: 1.02 }}
                whileTap={loading ? undefined : { scale: 0.98 }}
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
              </m.button>
            </form>

            <m.div 
              className="mt-6"
              {...animationVariants.fadeIn(0.6)}
            >
              <m.button
                type="button"
                onClick={handleResendCode}
                disabled={!canResend || resendLoading}
                className="w-full flex items-center justify-center gap-2 text-pier-verde hover:text-pier-verde-oscuro font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={canResend && !resendLoading ? { scale: 1.02 } : undefined}
                whileTap={canResend && !resendLoading ? { scale: 0.98 } : undefined}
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
              </m.button>
            </m.div>

            <m.div 
              className="mt-6 text-center"
              {...animationVariants.fadeIn(0.7)}
            >
              <m.button
                type="button"
                onClick={() => setStep('register')}
                className="text-sm text-gray-600 hover:text-gray-900 transition"
                whileHover={{ scale: 1.05 }}
              >
                ← Cambiar email
              </m.button>
            </m.div>
          </m.div>

          <m.div 
            className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg"
            {...animationVariants.slideIn(0.8)}
          >
            <p className="text-xs text-blue-800">
              <strong>Revisa tu bandeja de spam</strong> si no ves el email.
              El código es válido por 24 horas.
            </p>
          </m.div>
        </m.div>
      </div>
      </LazyMotion>
    );
  }

  // Pantalla de registro
  return (
    <LazyMotion features={domAnimation} strict>
      <div className="relative min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4 py-32 overflow-hidden">
        <title>Crear cuenta · Pier Repostería</title>
        {/* Ripple de fondo */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <Ripple 
            mainCircleSize={500}
            mainCircleOpacity={0.55}
            numCircles={10}
          />
        </div>

        <m.div 
          className="relative z-10 w-full max-w-2xl"
          {...animationVariants.container}
        >
        <m.div 
          className="text-center mb-8"
          {...animationVariants.header}
        >
          <m.div 
            className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg"
            whileHover={hoverScale}
            whileTap={tapScale}
          >
            <span className="text-3xl">🍰</span>
          </m.div>
          <m.h1 
            className="text-3xl font-bold text-gray-900 mb-2"
            {...animationVariants.fadeIn(0.2)}
          >
            Pier Repostería
          </m.h1>
          <m.p 
            className="text-gray-600"
            {...animationVariants.fadeIn(0.3)}
          >
            Únete a Pier Repostería
          </m.p>
        </m.div>

        <m.div 
          className="relative bg-white rounded-2xl shadow-xl p-8 overflow-visible"
          {...animationVariants.card}
        >
          {/* BorderBeam animado - Dorado */}
          <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
            <BorderBeam
              size={300}
              duration={12}
              delay={0}
              borderWidth={3}
              anchor={90}
              className="[--color-from:#d4a574] [--color-to:transparent]"
            />
          </div>
          
          {/* BorderBeam animado - Verde */}
          <div className="absolute inset-0 pointer-events-none rounded-2xl overflow-hidden">
            <BorderBeam
              size={300}
              duration={12}
              delay={6}
              borderWidth={2}
              anchor={90}
              className="[--color-from:#6b7c3e] [--color-to:transparent]"
            />
          </div>

          {error && (
            <m.div 
              className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2"
              {...animationVariants.errorMessage}
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </m.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <m.div {...animationVariants.slideIn(0.3)}>
                <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre
                </label>
                <AnimatedInput
                  id="nombre"
                  name="nombre"
                  type="text"
                  value={formData.nombre}
                  onChange={handleChange}
                  placeholder="Juan"
                  required
                  minLength={2}
                  icon={User}
                  whileFocus={inputFocusScale}
                />
              </m.div>

              <m.div {...animationVariants.slideIn(0.35)}>
                <label htmlFor="apellido" className="block text-sm font-medium text-gray-700 mb-2">
                  Apellido
                </label>
                <AnimatedInput
                  id="apellido"
                  name="apellido"
                  type="text"
                  value={formData.apellido}
                  onChange={handleChange}
                  placeholder="Pérez"
                  required
                  minLength={2}
                  icon={User}
                  whileFocus={inputFocusScale}
                />
              </m.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <m.div {...animationVariants.slideIn(0.4)}>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Correo Electrónico
                </label>
                <AnimatedInput
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="correo@ejemplo.com"
                  required
                  icon={Mail}
                  whileFocus={inputFocusScale}
                />
              </m.div>

              <m.div {...animationVariants.slideIn(0.45)}>
                <label htmlFor="telefono" className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono
                </label>
                <AnimatedInput
                  id="telefono"
                  name="telefono"
                  type="tel"
                  value={formData.telefono}
                  onChange={handleChange}
                  placeholder="(555) 123-4567"
                  required
                  minLength={10}
                  icon={Phone}
                  whileFocus={inputFocusScale}
                />
              </m.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <m.div {...animationVariants.slideIn(0.5)}>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Contraseña
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••"
                  showPassword={showPassword}
                  onToggle={toggleShowPassword}
                  required
                  whileFocus={inputFocusScale}
                  buttonHover={buttonHover}
                  buttonTap={buttonTap}
                  helperText="Mínimo 6 caracteres, debe incluir letras y números"
                />
              </m.div>

              <m.div {...animationVariants.slideIn(0.55)}>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  Confirmar Contraseña
                </label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••"
                  showPassword={showConfirmPassword}
                  onToggle={toggleShowConfirmPassword}
                  required
                  whileFocus={inputFocusScale}
                  buttonHover={buttonHover}
                  buttonTap={buttonTap}
                />
              </m.div>
            </div>

            {/* Checkboxes de Términos y Políticas */}
            <m.div 
              className="space-y-4 pt-4 border-t border-gray-200"
              {...animationVariants.slideIn(0.6)}
            >
              <AnimatedCheckbox
                id="acceptTerms"
                name="acceptTerms"
                checked={acceptTerms}
                onChange={handleAcceptTermsChange}
                label="He leído y acepto los"
                linkTo="/legales?tab=terms"
                linkText="Términos y Condiciones"
              />

              <AnimatedCheckbox
                id="acceptPrivacy"
                name="acceptPrivacy"
                checked={acceptPrivacy}
                onChange={handleAcceptPrivacyChange}
                label="Acepto la"
                linkTo="/legales?tab=privacy"
                linkText="Política de Privacidad"
              />

              <p className="text-xs text-gray-500 italic">
                * Campos obligatorios
              </p>
            </m.div>

            <m.button
              type="submit"
              disabled={loading || !acceptTerms || !acceptPrivacy}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              {...animationVariants.slideIn(0.7)}
              whileHover={loading || !acceptTerms || !acceptPrivacy ? undefined : { scale: 1.02 }}
              whileTap={loading || !acceptTerms || !acceptPrivacy ? undefined : { scale: 0.98 }}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Creando cuenta...
                </>
              ) : (!acceptTerms || !acceptPrivacy) ? (
                <>
                  <AlertCircle className="h-5 w-5" />
                  Acepta los términos para continuar
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  Crear Cuenta
                </>
              )}
            </m.button>
          </form>

          {/* Divider */}
          <m.div 
            className="relative my-6"
            {...animationVariants.fadeIn(0.8)}
          >
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">O regístrate con</span>
            </div>
          </m.div>

          {/* Botón de Google */}
          <m.button
            type="button"
            onClick={handleGoogleRegister}
            disabled={!acceptTerms || !acceptPrivacy}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-300 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            {...animationVariants.slideIn(0.9)}
            whileHover={acceptTerms && acceptPrivacy ? { scale: 1.02, y: -2 } : undefined}
            whileTap={acceptTerms && acceptPrivacy ? { scale: 0.98 } : undefined}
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
          </m.button>

          <m.div 
            className="mt-6 text-center"
            {...animationVariants.fadeIn(1.0)}
          >
            <p className="text-sm text-gray-600">
              ¿Ya tienes una cuenta?{' '}
              <Link
                to="/login"
                className="font-medium text-pier-verde hover:text-pier-verde-oscuro transition"
              >
                <m.span whileHover={{ scale: 1.05 }} className="inline-block">
                  Inicia sesión aquí
                </m.span>
              </Link>
            </p>
          </m.div>
        </m.div>
      </m.div>
    </div>
    </LazyMotion>
  );
}

// ✅ OPTIMIZACIÓN MÁXIMA: Exportar componente memoizado
export default memo(Registro);
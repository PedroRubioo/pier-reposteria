import { AlertCircle, Eye, EyeOff, Lock, LogIn, Mail, type LucideIcon } from 'lucide-react';
import { useState, useCallback, useMemo, memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LazyMotion, domAnimation, m, type TargetAndTransition } from 'framer-motion';
import { BorderBeam } from '../../components/UI/login/border-beam';
import { Ripple } from '../../components/UI/login/ripple';
import { useAuth } from '../../context/AuthContext';

interface AnimatedInputProps {
  id: string;
  name: string;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  required?: boolean;
  icon: LucideIcon;
  whileFocus?: TargetAndTransition;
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
}

// ✅ OPTIMIZACIÓN: Componente de input memoizado
const AnimatedInput = memo(({
  id,
  name,
  type,
  value,
  onChange,
  placeholder,
  required = false,
  icon: Icon,
  whileFocus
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
      value={value}
      onChange={onChange}
      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pier-verde focus:border-transparent transition"
      placeholder={placeholder}
      whileFocus={whileFocus}
    />
  </div>
));
AnimatedInput.displayName = 'AnimatedInput';

// ✅ OPTIMIZACIÓN: Componente de password memoizado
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
  buttonTap
}: PasswordInputProps) => (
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
));
PasswordInput.displayName = 'PasswordInput';

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  // ✅ OPTIMIZACIÓN: Variantes memoizadas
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
    slideUp: (delay: number) => ({
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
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

  // ✅ OPTIMIZACIÓN: Handlers memoizados
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  const toggleShowPassword = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      
      if (result.success) {
        const user = JSON.parse(localStorage.getItem('pierreposteria_current_user') || '{}');
        
        console.log('✅ Login exitoso, redirigiendo...', user.rol);
        
        switch (user.rol) {
          case 'cliente':
            navigate('/cliente/dashboard');
            break;
          case 'empleado':
            navigate('/empleado/dashboard');
            break;
          case 'repartidor':
            navigate('/repartidor/entregas');
            break;
          case 'gerencia':
            navigate('/gerencia/dashboard');
            break;
          case 'direccion_general':
            navigate('/direccion/dashboard');
            break;
          default:
            navigate('/');
        }
      } else {
        if (result.needsVerification || result.message?.toLowerCase().includes('verifica tu correo')) {
          setNeedsVerification(true);
          setError('Por favor verifica tu correo electrónico antes de iniciar sesión.');
        } else {
          setError(result.message || 'Email o contraseña incorrectos');
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [formData.email, formData.password, login, navigate]);

  const handleGoogleLogin = useCallback(() => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    window.location.href = `${backendUrl}/api/auth/google`;
  }, []);

  const handleResendVerification = useCallback(() => {
    navigate('/registro', { state: { email: formData.email, resend: true } });
  }, [formData.email, navigate]);

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="relative min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center p-4 overflow-hidden py-32">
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
          {/* Header con animación */}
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
              Inicia sesión en tu cuenta
            </m.p>
          </m.div>

          {/* Card con BorderBeam - rounded-2xl = 16px radius */}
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

            {/* Mensaje de error con animación */}
            {error && (
              <m.div 
                className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2"
                {...animationVariants.errorMessage}
              >
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p>{error}</p>
                  {needsVerification && (
                    <m.button
                      type="button"
                      onClick={handleResendVerification}
                      className="mt-2 text-sm font-medium text-red-800 hover:text-red-900 underline"
                      whileHover={{ scale: 1.05 }}
                      whileTap={tapScale}
                    >
                      Reenviar código de verificación
                    </m.button>
                  )}
                </div>
              </m.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Campo Email con animación */}
              <m.div {...animationVariants.slideIn(0.3)}>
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

              {/* Campo Password con animación */}
              <m.div {...animationVariants.slideIn(0.4)}>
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
                />
              </m.div>

              {/* Link olvidaste contraseña con animación */}
              <m.div 
                className="flex items-center justify-end"
                {...animationVariants.fadeIn(0.5)}
              >
                <Link
                  to="/recuperar-contrasena"
                  className="text-sm font-medium text-pier-verde hover:text-pier-verde-oscuro transition"
                >
                  <m.span whileHover={{ scale: 1.05 }} className="inline-block">
                    ¿Olvidaste tu contraseña?
                  </m.span>
                </Link>
              </m.div>

              {/* Botón submit con animación */}
              <m.button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                {...animationVariants.slideUp(0.6)}
                whileHover={loading ? undefined : { scale: 1.02 }}
                whileTap={loading ? undefined : { scale: 0.98 }}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Iniciando sesión...
                  </>
                ) : (
                  <>
                    <LogIn className="h-5 w-5" />
                    Iniciar Sesión
                  </>
                )}
              </m.button>
            </form>

            {/* Divisor con animación */}
            <m.div 
              className="relative my-6"
              {...animationVariants.fadeIn(0.7)}
            >
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">O continúa con</span>
              </div>
            </m.div>

            {/* Botón Google con animación */}
            <m.button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-300 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 transition"
              {...animationVariants.slideUp(0.8)}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continuar con Google
            </m.button>

            {/* Footer con animación */}
            <m.div 
              className="mt-6 text-center"
              {...animationVariants.fadeIn(0.9)}
            >
              <p className="text-sm text-gray-600">
                ¿No tienes una cuenta?{' '}
                <Link
                  to="/registro"
                  className="font-medium text-pier-verde hover:text-pier-verde-oscuro transition"
                >
                  <m.span whileHover={{ scale: 1.05 }} className="inline-block">
                    Regístrate aquí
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
export default memo(Login);
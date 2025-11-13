import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function GoogleCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    const userString = searchParams.get('user');
    const error = searchParams.get('error');

    if (error) {
      console.error('Error en autenticación con Google:', error);
      navigate('/login?error=google_auth_failed');
      return;
    }

    if (token && userString) {
      try {
        const user = JSON.parse(decodeURIComponent(userString));
        
        // Guardar en localStorage
        localStorage.setItem('pierreposteria_token', token);
        localStorage.setItem('pierreposteria_current_user', JSON.stringify(user));
        
        console.log('✅ Login con Google exitoso, redirigiendo...', user.rol);
        
        // Redirigir según el rol
        switch (user.rol) {
          case 'cliente':
            navigate('/cliente/dashboard');
            break;
          case 'empleado':
            navigate('/empleado/dashboard');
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
      } catch (error) {
        console.error('Error procesando datos de Google:', error);
        navigate('/login?error=processing_error');
      }
    } else {
      navigate('/login');
    }
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg animate-pulse">
          <span className="text-3xl">🍰</span>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Iniciando sesión...</h2>
        <p className="text-gray-600">Espera un momento</p>
        <div className="mt-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pier-verde mx-auto"></div>
        </div>
      </div>
    </div>
  );
}
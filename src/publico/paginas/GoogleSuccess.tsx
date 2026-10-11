import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { rutaInicioPorRol } from '../../utils/rutaInicioPorRol';
import { useAuth } from '../../context/AuthContext';

export default function GoogleSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { iniciarSesion } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const userString = searchParams.get('user');

    if (token && userString) {
      try {
        const user = JSON.parse(decodeURIComponent(userString));

        // Por el contexto, no directo a localStorage: si no, las rutas
        // protegidas no ven la sesión y mandan de vuelta a /login
        iniciarSesion(token, user);

        // replace: que "atrás" no regrese a esta URL con el token
        navigate(rutaInicioPorRol(user.rol), { replace: true });
      } catch (error) {
        console.error('Error procesando datos de Google:', error);
        navigate('/login?error=processing_error', { replace: true });
      }
    } else {
      console.error('Datos faltantes en la respuesta de Google');
      navigate('/login?error=missing_data', { replace: true });
    }
  }, [searchParams, navigate, iniciarSesion]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl mb-4 shadow-lg animate-pulse">
          <span className="text-3xl">🍰</span>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Iniciando sesión con Google...</h2>
        <p className="text-gray-600">Espera un momento</p>
        <div className="mt-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pier-verde mx-auto"></div>
        </div>
      </div>
    </div>
  );
}
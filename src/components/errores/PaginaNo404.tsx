import { Home, ArrowLeft, Search, ShoppingBag, HelpCircle, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PaginaNo404() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pier-arena via-white to-pier-verde/10 px-4">
      <div className="text-center max-w-lg">
        {/* Ícono visual */}
        <div className="text-8xl mb-6">🔍</div>
        
        {/* Código de error */}
        <div className="text-8xl font-bold text-pier-verde mb-4 font-heading">404</div>
        
        {/* Título */}
        <h1 className="text-3xl md:text-4xl font-bold text-pier-verde-oscuro mb-4 font-heading">
          ¡Página No Encontrada!
        </h1>
        
        {/* Descripción */}
        <p className="text-lg text-gray-600 mb-8">
          Lo sentimos, la página que buscas no existe o ha sido movida. 
          Tal vez se la comieron... 🍰
        </p>

        {/* Información */}
        <div className="bg-pier-verde/10 border-l-4 border-pier-verde p-4 mb-8 text-left rounded-r-lg">
          <p className="text-pier-verde-oscuro font-semibold mb-2 flex items-center gap-2">
            <Search size={18} />
            ¿Qué pasó?
          </p>
          <p className="text-gray-600 text-sm">
            No pudimos encontrar la página que solicitaste. Verifica la URL o navega a otra sección.
          </p>
        </div>

        {/* Botones de acción */}
        <div className="flex gap-4 justify-center flex-wrap mb-8">
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-pier-verde text-white font-semibold rounded-full hover:bg-pier-verde-oscuro transition-all duration-300 hover:scale-105 shadow-lg flex items-center gap-2"
          >
            <Home size={18} />
            Volver al Inicio
          </button>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-white text-pier-verde-oscuro font-semibold border-2 border-pier-verde rounded-full hover:bg-pier-verde/10 transition-all duration-300 flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            Atrás
          </button>
        </div>

        {/* Enlaces rápidos */}
        <div className="text-gray-600 text-sm">
          <p className="mb-4 font-semibold text-pier-verde-oscuro">O navega a:</p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button
              onClick={() => navigate('/productos')}
              className="flex items-center gap-1 text-pier-verde hover:text-pier-verde-oscuro transition-colors hover:underline"
            >
              <ShoppingBag size={16} />
              Productos
            </button>
            <span className="text-pier-dorado">•</span>
            <button
              onClick={() => navigate('/contacto')}
              className="flex items-center gap-1 text-pier-verde hover:text-pier-verde-oscuro transition-colors hover:underline"
            >
              <Phone size={16} />
              Contacto
            </button>
            <span className="text-pier-dorado">•</span>
            <button
              onClick={() => navigate('/preguntas-frecuentes')}
              className="flex items-center gap-1 text-pier-verde hover:text-pier-verde-oscuro transition-colors hover:underline"
            >
              <HelpCircle size={16} />
              FAQ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
import { Home, RefreshCw, Phone, ShoppingBag, HelpCircle, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PaginaError500() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pier-arena via-white to-pier-dorado/10 px-4">
      <div className="text-center max-w-lg">
        {/* Ícono visual */}
        <div className="text-8xl mb-6 animate-pulse">🔥</div>
        
        {/* Código de error */}
        <div className="text-8xl font-bold text-pier-dorado mb-4 font-heading">500</div>
        
        {/* Título */}
        <h1 className="text-3xl md:text-4xl font-bold text-pier-verde-oscuro mb-4 font-heading">
          ¡Error Interno del Servidor!
        </h1>
        
        {/* Descripción */}
        <p className="text-lg text-gray-600 mb-8">
          Algo salió mal en nuestro horno digital. 
          No te preocupes, nuestro equipo ya está trabajando en ello. 👨‍🍳
        </p>

        {/* Estado */}
        <div className="bg-pier-dorado/10 border-l-4 border-pier-dorado p-4 mb-8 text-left rounded-r-lg">
          <p className="text-pier-verde-oscuro font-semibold mb-2 flex items-center gap-2">
            <AlertTriangle size={18} className="text-pier-dorado" />
            Estado
          </p>
          <p className="text-gray-600 text-sm">
            Estamos investigando el problema. Por favor, intenta de nuevo en unos momentos.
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
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-white text-pier-verde-oscuro font-semibold border-2 border-pier-dorado rounded-full hover:bg-pier-dorado/10 transition-all duration-300 flex items-center gap-2"
          >
            <RefreshCw size={18} />
            Reintentar
          </button>
        </div>

        {/* Información de contacto */}
        <div className="bg-white rounded-2xl p-6 border border-pier-verde/20 shadow-lg mb-6">
          <p className="text-pier-verde-oscuro font-semibold mb-3">¿Necesitas ayuda urgente?</p>
          <p className="text-gray-600 text-sm mb-4">
            Si el problema persiste, no dudes en contactarnos.
          </p>
          <button
            onClick={() => navigate('/contacto')}
            className="text-pier-verde hover:text-pier-verde-oscuro font-semibold transition-colors flex items-center gap-2 mx-auto"
          >
            <Phone size={16} />
            Contáctanos aquí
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
              onClick={() => navigate('/nosotros')}
              className="flex items-center gap-1 text-pier-verde hover:text-pier-verde-oscuro transition-colors hover:underline"
            >
              Nosotros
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
import { Home, ArrowLeft, Phone, ShoppingBag, HelpCircle, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PaginaError400() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pier-arena via-white to-pier-dorado/20 px-4">
      <div className="text-center max-w-lg">
        {/* Ícono visual */}
        <div className="text-8xl mb-6">⚠️</div>
        
        {/* Código de error */}
        <div className="text-8xl font-bold text-pier-dorado-oscuro mb-4 font-heading">400</div>
        
        {/* Título */}
        <h1 className="text-3xl md:text-4xl font-bold text-pier-verde-oscuro mb-4 font-heading">
          ¡Solicitud Inválida!
        </h1>
        
        {/* Descripción */}
        <p className="text-lg text-gray-600 mb-8">
          La solicitud no se pudo procesar correctamente. 
          Parece que algo no cuadra en la receta... 🧁
        </p>

        {/* Sugerencias */}
        <div className="bg-pier-dorado/10 border-l-4 border-pier-dorado p-4 mb-8 text-left rounded-r-lg">
          <p className="text-pier-verde-oscuro font-semibold mb-2 flex items-center gap-2">
            <AlertCircle size={18} className="text-pier-dorado" />
            Posibles causas
          </p>
          <ul className="text-gray-600 text-sm space-y-1 ml-6">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-pier-dorado rounded-full"></span>
              Datos incompletos o inválidos
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-pier-dorado rounded-full"></span>
              Campos mal formateados
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-pier-dorado rounded-full"></span>
              Información duplicada
            </li>
          </ul>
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
            className="px-6 py-3 bg-white text-pier-verde-oscuro font-semibold border-2 border-pier-dorado rounded-full hover:bg-pier-dorado/10 transition-all duration-300 flex items-center gap-2"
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
            <span className="text-pier-dorado">•</span>
            <button
              onClick={() => navigate('/productos')}
              className="flex items-center gap-1 text-pier-verde hover:text-pier-verde-oscuro transition-colors hover:underline"
            >
              <ShoppingBag size={16} />
              Productos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
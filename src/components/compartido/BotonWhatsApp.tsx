import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

interface BotonWhatsAppProps {
  telefono?: string;
  mensaje?: string;
}

const BotonWhatsApp: React.FC<BotonWhatsAppProps> = ({ 
  telefono = '527711234567', // NÃºmero de Pier ReposterÃ­a
  mensaje = 'Â¡Hola! Me gustarÃ­a hacer un pedido en Pier ReposterÃ­a ðŸ°' 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showTooltip, setShowTooltip] = useState(true);

  // Ocultar tooltip despuÃ©s de 5 segundos
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setShowTooltip(false);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleClick = () => {
    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up flex items-center gap-3">
      {/* Tooltip */}
      {(showTooltip || isHovered) && (
        <div 
          className={`bg-white px-4 py-2 rounded-lg shadow-lg border border-gray-100 transition-all duration-300 ${
            showTooltip || isHovered ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
          }`}
        >
          <div className="flex items-center gap-2">
            <p className="text-sm text-gray-700 font-medium whitespace-nowrap">
              Â¿Necesitas ayuda? ðŸ’¬
            </p>
            {showTooltip && (
              <button 
                onClick={() => setShowTooltip(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* BotÃ³n WhatsApp */}
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative w-14 h-14 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 flex items-center justify-center"
        aria-label="Contactar por WhatsApp"
      >
        {/* Efecto de pulso */}
        <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-30"></span>
        
        {/* Icono */}
        <MessageCircle className="w-7 h-7 relative z-10" fill="currentColor" />
      </button>
    </div>
  );
};

export default BotonWhatsApp;
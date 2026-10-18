import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ScrollStack, { ScrollStackItem } from '../../components/UI/ScrollStack';
import { useContenidoSitio } from '../../sitio/ContenidoSitioProvider';

// Sección "Nuestros Productos" de la portada, separada en su propio archivo
// para poder cargarla diferida desde Inicio. Vive muy por debajo del pliegue
// y es la única parte de la portada que usa GSAP: sacarla del arranque quita
// esa librería del camino crítico, que es lo que retrasaba el primer pintado.
// Las tarjetas salen del bloque inicio.favoritos (editor del sitio).

export interface ProductoDestacado {
  /** URL de la foto; vacía = la tarjeta va sin foto */
  image: string;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

const ContenidoTarjeta: React.FC<{ product: ProductoDestacado }> = ({ product }) => (
  <div className="flex flex-col md:flex-row gap-6 h-full">
    {/* Imagen */}
    <div className="relative w-full md:w-2/5 h-48 md:h-full flex-shrink-0 rounded-2xl overflow-hidden">
      {product.image && (
        <img
          src={product.image}
          alt={product.title}
          width={600}
          height={600}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
        />
      )}
      {product.price && (
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
          <span className="font-bold text-sm" style={{ color: product.textColor }}>{product.price}</span>
        </div>
      )}
    </div>

    {/* Contenido */}
    <div className="flex flex-col justify-center flex-1 py-2">
      <span
        className="text-xs font-bold uppercase tracking-wider mb-2"
        style={{ color: product.accentColor }}
      >
        {product.subtitle}
      </span>
      <h3 className="text-2xl md:text-3xl font-bold mb-3" style={{ color: product.textColor }}>
        {product.title}
      </h3>
      <p className="text-gray-600 text-sm md:text-base leading-relaxed mb-6">
        {product.description}
      </p>
      <Link
        to="/productos"
        className="inline-flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-full
                   transition-all duration-300 hover:scale-105 hover:shadow-lg w-fit"
        style={{
          backgroundColor: product.textColor,
          color: 'white',
        }}
      >
        Ver más <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  </div>
);

const SeccionProductosStack: React.FC<{ productos: ProductoDestacado[] }> = ({ productos }) => {
  const { contenido, borrador } = useContenidoSitio();

  // GSAP mide la página al montar la pila, pero lo editable que va ARRIBA
  // (¿Por qué elegirnos?, la promoción que puede ocultarse, los títulos)
  // puede cambiar de alto después: cuando llega lo publicado o con cada
  // cambio del borrador en la vista previa del editor. Se vuelve a medir para
  // que la pila se fije donde realmente quedó.
  useEffect(() => {
    const espera = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    return () => window.clearTimeout(espera);
  }, [contenido, borrador]);

  return (
    // ScrollStack arma su animación al montar con las tarjetas que haya: con
    // otra cantidad (editor del sitio) se vuelve a montar para rearmarla
    <ScrollStack
      key={productos.length}
      baseScale={0.85}
      itemScale={0.03}
      stackGap={28}
      stackPosition="18%"
      dimAmount={0.55}
      cardHeight="22rem"
      scrollLength="500vh"
    >
      {productos.map((product, index) => (
        <ScrollStackItem
          key={index}
          style={{ backgroundColor: product.bgColor }}
        >
          <ContenidoTarjeta product={product} />
        </ScrollStackItem>
      ))}
    </ScrollStack>
  );
};

export default SeccionProductosStack;

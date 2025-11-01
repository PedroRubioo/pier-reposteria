import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EncabezadoPublico from './publico/layout/EncabezadoPublico';
import PieDePaginaPublico from './publico/layout/PieDePaginaPublico';
import Inicio from './publico/paginas/Inicio';

// Páginas placeholder para las otras rutas
const Productos = () => (
  <div className="min-h-screen pt-24 pb-12 px-4">
    <div className="max-w-7xl mx-auto">
      <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">
        Productos
      </h1>
      <p className="text-gray-600">Página de productos en construcción...</p>
    </div>
  </div>
);

const Nosotros = () => (
  <div className="min-h-screen pt-24 pb-12 px-4">
    <div className="max-w-7xl mx-auto">
      <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">
        Nosotros
      </h1>
      <p className="text-gray-600">Página sobre nosotros en construcción...</p>
    </div>
  </div>
);

const Contacto = () => (
  <div className="min-h-screen pt-24 pb-12 px-4">
    <div className="max-w-7xl mx-auto">
      <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">
        Contacto
      </h1>
      <p className="text-gray-600">Página de contacto en construcción...</p>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <div className="flex flex-col min-h-screen">
        <EncabezadoPublico />
        <main className="flex-grow pt-20">
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/nosotros" element={<Nosotros />} />
            <Route path="/contacto" element={<Contacto />} />
          </Routes>
        </main>
        <PieDePaginaPublico />
      </div>
    </Router>
  );
}

export default App;
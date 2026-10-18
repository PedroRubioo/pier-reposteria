import React, { useState } from 'react';
import { Settings, Palette, Tag, type LucideIcon } from 'lucide-react';
import ConfiguracionSistema from './ConfiguracionSistema';
import PersonalizacionSitio from './PersonalizacionSitio';
import TemporadasPromociones from './TemporadasPromociones';

// Los textos y fotos de las páginas públicas se editan en Dirección →
// Editor del sitio (/direccion/sitio), con vista previa real.
type TabKey = 'sistema' | 'sitio' | 'promociones';

const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'sistema', label: 'Sistema', icon: Settings },
  { key: 'sitio', label: 'Personalización', icon: Palette },
  { key: 'promociones', label: 'Promociones', icon: Tag },
];

const Configuracion: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('sistema');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 bg-[#2d1b4e] rounded-xl p-1 shadow-sm overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                tab === t.key ? 'bg-white text-[#2d1b4e]' : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'sistema' && <ConfiguracionSistema />}
      {tab === 'sitio' && <PersonalizacionSitio />}
      {tab === 'promociones' && <TemporadasPromociones />}
    </div>
  );
};

export default Configuracion;

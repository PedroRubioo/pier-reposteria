import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Bike, User, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Logo from '../../cliente/assets/PierLogo.jpg';

// Layout mobile-first: el repartidor usa el sistema desde el teléfono.
// Barra superior compacta + navegación inferior tipo app.
const LayoutRepartidor: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => { await logout(); navigate('/'); };

  const tabs = [
    { name: 'Entregas', path: '/repartidor/entregas', icon: Bike },
    { name: 'Perfil', path: '/repartidor/perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="sticky top-0 z-40 h-14 bg-[#1a2744] text-white flex items-center justify-between px-4 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg overflow-hidden ring-1 ring-pier-dorado/40">
            <img src={Logo} alt="Pier" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Pier Repostería</p>
            <p className="text-[10px] text-pier-dorado/80">Repartidor · {user?.nombre || ''}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="p-2 text-white/60 hover:text-white transition-colors" title="Cerrar sesión">
          <LogOut size={18} />
        </button>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto p-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="max-w-2xl mx-auto flex">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = location.pathname === tab.path;
            return (
              <Link key={tab.path} to={tab.path}
                className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${active ? 'text-[#1a2744]' : 'text-gray-400 hover:text-gray-600'}`}>
                <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>{tab.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default LayoutRepartidor;

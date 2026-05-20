
import React from 'react';
import { Home, ClipboardList, Camera, BookOpen, User } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export const FarmerNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { label: t('home'),    path: '/farmer',         icon: Home },
    { label: t('diary'),   path: '/farmer/diary',   icon: BookOpen },
    { label: t('scan'),    path: '/farmer/scan',    icon: Camera, isFab: true },
    { label: t('history'), path: '/farmer/history', icon: ClipboardList },
    { label: t('profile'), path: '/farmer/profile', icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 pb-safe z-50 h-16 sm:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
      <div className="flex justify-around items-center h-full px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          if (item.isFab) {
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative -top-5 bg-[#139E1C] text-white p-4 rounded-full shadow-xl border-4 border-white active:scale-95 transition-transform"
                style={{ boxShadow: '0 4px 20px rgba(19,158,28,0.45)' }}
              >
                <Icon size={26} />
              </button>
            );
          }

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center justify-center w-full h-full"
            >
              <div className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-2xl transition-all ${
                active ? 'bg-green-100' : ''
              }`}>
                <Icon
                  size={22}
                  strokeWidth={active ? 2.5 : 2}
                  className={active ? 'text-[#139E1C]' : 'text-gray-400'}
                />
                <span className={`text-[10px] font-semibold mt-0.5 ${active ? 'text-[#139E1C] font-bold' : 'text-gray-400'}`}>
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

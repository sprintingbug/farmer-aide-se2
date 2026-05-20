import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, languages } from '../../context/LanguageContext';
import { Language } from '../../types';
import { useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Phone, Shield, HelpCircle, ChevronRight, Globe, X } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [showLangOptions, setShowLangOptions] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Gradient Header */}
      <div
        className="pb-20 relative overflow-hidden"
        style={{ background: 'linear-gradient(150deg, #032d06 0%, #0a5c0f 40%, #139E1C 100%)' }}
      >
        <div className="absolute top-0 right-0 w-56 h-56 bg-white/5 rounded-full -mr-16 -mt-16" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/10 rounded-full -ml-12 -mb-12 blur-xl" />

        <div className="relative z-10 px-6 pt-8 pb-4 flex items-center gap-5">
          {/* Avatar circle */}
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl border-2 border-white/30 shrink-0"
            style={{ background: 'rgba(255,255,255,0.18)' }}
          >
            {initials}
          </div>
          <div>
            <h1 className="text-2xl font-black text-white leading-tight">{user?.name}</h1>
            <div className="flex items-center gap-1 text-white/70 text-xs font-semibold mt-1">
              <MapPin size={12} />
              <span>{user?.barangay}, {user?.municipality}</span>
            </div>
            <div className="flex items-center gap-1 text-white/70 text-xs font-semibold mt-0.5">
              <Phone size={12} />
              <span>{user?.mobileNumber}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-12 relative z-20 space-y-5">
        {/* Menu Section */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          {/* Language Selector */}
          <div className="border-b border-gray-100">
            <button
              onClick={() => setShowLangOptions(!showLangOptions)}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3 text-gray-700">
                <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Globe size={18} className="text-blue-600" />
                </div>
                <span className="font-semibold text-sm">{t('language')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-[#139E1C] font-bold">{languages[language]}</span>
                <ChevronRight size={16} className={`text-gray-300 transition-transform ${showLangOptions ? 'rotate-90' : ''}`} />
              </div>
            </button>

            {showLangOptions && (
              <div className="bg-gray-50 px-4 py-2 space-y-1">
                {(Object.keys(languages) as Language[]).map((langKey) => (
                  <button
                    key={langKey}
                    onClick={() => { setLanguage(langKey); setShowLangOptions(false); }}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm flex items-center justify-between font-medium transition-colors ${
                      language === langKey
                        ? 'bg-green-100 text-[#139E1C] font-bold'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {languages[langKey]}
                    {language === langKey && <div className="w-2 h-2 rounded-full bg-[#139E1C]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button className="w-full flex items-center justify-between p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center gap-3 text-gray-700">
              <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
                <Shield size={18} className="text-purple-600" />
              </div>
              <span className="font-semibold text-sm">{t('accountSecurity')}</span>
            </div>
            <ChevronRight size={16} className="text-gray-300" />
          </button>

          <button className="w-full flex items-center justify-between p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center gap-3 text-gray-700">
              <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center">
                <HelpCircle size={18} className="text-amber-600" />
              </div>
              <span className="font-semibold text-sm">{t('helpSupport')}</span>
            </div>
            <ChevronRight size={16} className="text-gray-300" />
          </button>

          <div className="p-4">
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full py-3.5 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <LogOut size={16} /> {t('logOut')}
            </button>
          </div>
        </div>

        <div className="text-center pb-4">
          <p className="text-xs text-gray-400">{t('version')}</p>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-black text-gray-900 text-lg">Log Out?</h3>
                <p className="text-sm text-gray-500 mt-1">You'll need to sign in again to continue.</p>
              </div>
              <button onClick={() => setShowLogoutConfirm(false)} className="bg-gray-100 p-1.5 rounded-full">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="flex gap-3 mt-2">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-3 border-2 border-gray-200 text-gray-600 font-bold rounded-xl text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl text-sm"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

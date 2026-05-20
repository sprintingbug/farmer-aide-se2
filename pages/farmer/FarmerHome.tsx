import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  CloudSun, Cloud, CloudRain as CloudRainIcon,
  BookOpen,
  AlertTriangle,
  ChevronRight,
  CloudRain,
  FlaskConical,
  X,
  Bell,
  ScanLine,
  Clock,
  Leaf,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAdvisories, getDiseases, getScans, getWeatherData } from '../../services/mockService';
import { Advisory, UserRole } from '../../types';
import { format } from 'date-fns';
import hiwoRain from './assets/hiworain.jpg';



const DISEASE_DOT: Record<string, string> = {
  d1: 'bg-orange-400', d2: 'bg-red-400',  d3: 'bg-purple-400',
  d4: 'bg-blue-400',   d5: 'bg-blue-400', d6: 'bg-orange-400',
  d7: 'bg-purple-400', d8: 'bg-orange-400', d9: 'bg-orange-400',
  d10: 'bg-blue-400',  d11: 'bg-blue-400',  d12: 'bg-blue-400',
  d13: 'bg-yellow-400', d14: 'bg-orange-400', d15: 'bg-orange-400', d16: 'bg-gray-400',
};

export const FarmerHome: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const advisories = getAdvisories();
  const urgentAdvisory = advisories.find((a) => a.isUrgent);
  const diseases = getDiseases().slice(0, 3);
  const [selectedAdvisory, setSelectedAdvisory] = useState<Advisory | null>(null);

  const userScans = getScans(UserRole.FARMER, user?.id);
  const pendingScans = userScans.filter(s => s.status === 'pending');
  const validatedScans = userScans.filter(s => s.status === 'validated');
  const rejectedScans = userScans.filter(s => s.status === 'rejected');
  const latestScan = userScans[0] ?? null;
  const [advisoryDismissed, setAdvisoryDismissed] = useState(
    () => localStorage.getItem('advisory_banner_dismissed') === 'true'
  );
  const [advisoryCardDismissed, setAdvisoryCardDismissed] = useState(false);

  const [homeWeather, setHomeWeather] = useState<any>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  useEffect(() => {
    const loc = user?.barangay && user?.municipality
      ? `${user.barangay}, ${user.municipality}`
      : user?.municipality;
    const timeout = new Promise<null>(res => setTimeout(() => res(null), 6000));
    Promise.race([getWeatherData(loc), timeout])
      .then(w => { if (w) setHomeWeather(w); })
      .catch(() => {})
      .finally(() => setWeatherLoading(false));
  }, [user]);

  const weatherTemp = homeWeather ? `${Math.round(homeWeather.main.temp)}°C` : '–';
  const weatherDesc = homeWeather?.weather?.[0]?.main ?? (weatherLoading ? 'Loading...' : 'Offline');
  const weatherHumid = homeWeather ? `${homeWeather.main.humidity}%` : '–';
  const weatherWind = homeWeather ? `${Math.round(homeWeather.wind.speed * 3.6)} km/h` : '–';
  const weatherRain = homeWeather?.rain?.['1h'] ? `${homeWeather.rain['1h']}mm` : homeWeather ? '0 mm' : '–';

  return (
    <div className="pb-20 relative">
      {/* Header */}
      <div className="text-white pb-16 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden" style={{background: 'linear-gradient(150deg, #032d06 0%, #0a5c0f 35%, #139E1C 75%, #1ec92a 100%)'}}>
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20"></div>
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/8 rounded-full -mr-8 mt-4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-16 -mb-16 blur-xl"></div>

        {/* Top bar: date + location */}
        <div className="relative z-10 flex justify-between items-center px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-1.5 text-white/70 text-xs font-semibold">
            <span>📍</span>
            <span>{user?.barangay}, {user?.municipality}</span>
          </div>
          <div className="flex items-center gap-2">
            {urgentAdvisory && advisoryDismissed && (
              <button
                onClick={() => setSelectedAdvisory(urgentAdvisory)}
                className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md active:scale-95 transition-transform"
              >
                <AlertTriangle size={11} />
                <span>Advisory</span>
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
              </button>
            )}
            <div className="text-white/70 text-xs font-semibold">
              {new Date().toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>

        {/* User info + mascot */}
        <div className="relative z-10 flex justify-between items-center px-6 pt-4">
          <div>
            <p className="text-white/70 text-sm font-medium">{t('greeting')},</p>
            <h1 className="text-3xl font-black leading-tight mt-0.5">{user?.name?.split(' ')[0]}</h1>
            <p className="text-white/60 text-xs font-medium mt-1 line-clamp-1">{user?.name}</p>
          </div>
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-2xl bg-white/20 blur-md scale-110"></div>
            <img
              src={hiwoRain}
              alt="Farmer Mascot"
              className="w-24 h-24 object-cover rounded-2xl border-2 border-white/30 shadow-2xl relative"
            />
            <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 bg-green-400 rounded-full border-2 border-white flex items-center justify-center shadow">
              <span className="text-[8px] font-black text-white">✓</span>
            </div>
          </div>
        </div>

        {/* Weather Card */}
        <div
          onClick={() => navigate('/farmer/weather')}
          className="relative z-10 mx-5 mt-5 rounded-2xl cursor-pointer active:scale-95 transition-transform border border-white/15 overflow-hidden"
          style={{background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(12px)'}}
        >
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                {!homeWeather || weatherDesc === 'Rain' || weatherDesc === 'Drizzle' || weatherDesc === 'Thunderstorm'
                  ? <CloudRainIcon size={28} className="drop-shadow" />
                  : weatherDesc === 'Clouds'
                  ? <Cloud size={28} className="drop-shadow" />
                  : <CloudSun size={28} className="drop-shadow" />}
              </div>
              <div>
                {weatherLoading
                  ? <div className="h-8 w-20 bg-white/20 rounded-lg animate-pulse" />
                  : <p className="font-black text-3xl leading-none">{weatherTemp}</p>}
                <p className="text-white/80 text-xs font-semibold mt-0.5">{weatherDesc}</p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-right">
              <div className="flex items-center gap-1.5 justify-end">
                <span className="text-white/60 text-[10px] font-bold uppercase tracking-wide">Rain</span>
                <span className="text-white text-xs font-black">{weatherRain}</span>
              </div>
              <div className="flex items-center gap-1.5 justify-end">
                <span className="text-white/60 text-[10px] font-bold uppercase tracking-wide">Humid</span>
                <span className="text-white text-xs font-black">{weatherHumid}</span>
              </div>
              <div className="flex items-center gap-1.5 justify-end">
                <span className="text-white/60 text-[10px] font-bold uppercase tracking-wide">Wind</span>
                <span className="text-white text-xs font-black">{weatherWind}</span>
              </div>
            </div>
          </div>
          <div className="px-4 pb-3 flex items-center gap-1 text-white/60">
            <span className="text-[10px] font-semibold">Tap for full forecast</span>
            <ChevronRight size={10} />
          </div>
        </div>
      </div>

      <div className="px-5 -mt-6 relative z-20 space-y-6">
        {/* Urgent Advisory Banner */}
        {urgentAdvisory && !advisoryDismissed && (
          <div className="rounded-2xl shadow-lg overflow-hidden text-white" style={{background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)'}}>
            <button
              onClick={() => setSelectedAdvisory(urgentAdvisory)}
              className="w-full text-left p-4 flex items-start space-x-3 active:opacity-80 transition-opacity"
            >
              <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle size={18} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-0.5">Urgent Advisory</p>
                <h3 className="font-bold text-sm mb-1">{urgentAdvisory.title}</h3>
                <p className="text-xs opacity-90 line-clamp-2">{urgentAdvisory.content}</p>
              </div>
              <ChevronRight size={16} className="text-white/60 shrink-0 mt-1" />
            </button>
            <div className="border-t border-white/20 px-4 py-2 flex justify-end">
              <button
                onClick={() => { setAdvisoryDismissed(true); localStorage.setItem('advisory_banner_dismissed', 'true'); }}
                className="flex items-center gap-1 text-white/70 hover:text-white text-[11px] font-semibold transition-colors"
              >
                <X size={13} />
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* View All Advisories Link */}
        {!advisoryCardDismissed && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <button
              onClick={() => navigate('/farmer/advisories')}
              className="w-full flex items-center justify-between p-4 active:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <Bell size={20} className="text-[#139E1C]" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-900 text-sm">LGU Advisories</p>
                  <p className="text-xs text-gray-400 mt-0.5">{advisories.length} {advisories.length !== 1 ? 'advisories' : 'advisory'} from your municipality</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-gray-300" />
            </button>
            <div className="border-t border-gray-100 px-4 py-2 flex justify-end">
              <button
                onClick={() => setAdvisoryCardDismissed(true)}
                className="flex items-center gap-1 text-gray-400 hover:text-gray-600 text-[11px] font-semibold transition-colors"
              >
                <X size={13} />
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Hero Scan CTA */}
        <div
          onClick={() => navigate('/farmer/scan')}
          className="rounded-2xl shadow-xl overflow-hidden relative cursor-pointer active:scale-[0.98] transition-transform"
          style={{background: 'linear-gradient(135deg, #032d06 0%, #0a5c0f 45%, #139E1C 100%)'}}
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-16 -mt-16 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full -ml-10 -mb-10 blur-lg pointer-events-none" />
          <div className="relative z-10 p-5 flex items-center gap-4">
            <div className="w-16 h-16 bg-white/15 rounded-2xl flex items-center justify-center shrink-0 border border-white/20">
              <ScanLine size={34} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mb-0.5">FARMER LENS</p>
              <h2 className="font-black text-xl text-white leading-tight">Scan a Leaf</h2>
              <p className="text-white/70 text-xs mt-1">Detect rice diseases instantly</p>
            </div>
            <div className="bg-white rounded-xl px-4 py-2.5 shadow-lg shrink-0">
              <span className="text-[#0a5c0f] font-black text-sm">Scan →</span>
            </div>
          </div>
        </div>

        {/* Quick Actions 2x2 */}
        <div className="grid grid-cols-2 gap-3">
          {([
            { path: '/farmer/weather',   label: 'Weather',     sub: 'Forecast & alerts',  Icon: CloudRain,    bg: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' },
            { path: '/farmer/diary',     label: 'Farm Diary',  sub: 'Log activities',     Icon: BookOpen,     bg: 'linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%)' },
            { path: '/farmer/history',   label: 'Scan History', sub: 'View past scans',   Icon: Clock,        bg: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' },
            { path: '/farmer/chemicals', label: 'Chemicals',   sub: 'Inputs & safety',    Icon: FlaskConical, bg: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)' },
          ] as const).map(({ path, label, sub, Icon, bg }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className="flex items-center gap-3 p-4 rounded-2xl active:scale-95 transition-transform shadow-md text-white"
              style={{ background: bg }}
            >
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                <Icon size={20} />
              </div>
              <div className="text-left min-w-0">
                <span className="font-bold text-sm block leading-tight">{label}</span>
                <span className="text-white/70 text-[11px]">{sub}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Scan Summary */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h3 className="font-bold text-gray-900 text-base border-l-4 border-[#139E1C] pl-3">My Scan Summary</h3>
            <button
              onClick={() => navigate('/farmer/history')}
              className="text-xs text-[#139E1C] font-bold flex items-center bg-green-50 px-3 py-1 rounded-full"
            >
              View All <ChevronRight size={14} />
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-2 px-4 pb-4">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-slate-700">{userScans.length}</span>
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">Total</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-amber-500">{pendingScans.length}</span>
              <span className="block text-[9px] font-bold text-amber-400 uppercase tracking-wide mt-0.5">Pending</span>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-[#139E1C]">{validatedScans.length}</span>
              <span className="block text-[9px] font-bold text-green-400 uppercase tracking-wide mt-0.5">Approved</span>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-red-500">{rejectedScans.length}</span>
              <span className="block text-[9px] font-bold text-red-400 uppercase tracking-wide mt-0.5">Rejected</span>
            </div>
          </div>

          {/* Latest scan */}
          {latestScan ? (
            <button
              onClick={() => navigate('/farmer/history')}
              className="w-full flex items-center gap-3 px-5 py-4 active:bg-gray-50 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                <img src={latestScan.imageUrl} alt="Latest scan" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 text-left min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-0.5">Latest Scan</p>
                <p className="font-black text-gray-900 text-sm truncate">{latestScan.aiDiagnosis}</p>
                <p className="text-xs text-gray-400 mt-0.5">{format(new Date(latestScan.date), 'MMM d, yyyy • h:mm a')}</p>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                latestScan.status === 'validated' ? 'bg-[#139E1C] text-white' :
                latestScan.status === 'rejected' ? 'bg-red-500 text-white' :
                'bg-amber-400 text-white'
              }`}>
                {latestScan.status === 'validated' ? 'Validated' : latestScan.status === 'rejected' ? 'Rejected' : 'Pending'}
              </span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/farmer/scan')}
              className="w-full flex items-center gap-3 px-5 py-4 active:bg-gray-50 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                <Leaf size={22} className="text-[#139E1C]" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-bold text-gray-700 text-sm">No scans yet</p>
                <p className="text-xs text-gray-400 mt-0.5">Tap to scan your first leaf</p>
              </div>
              <ChevronRight size={16} className="text-gray-300" />
            </button>
          )}
        </div>

        {/* Recent Updates (Knowledge Base) */}
        <div className="bg-white p-5 rounded-2xl shadow-md border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900 text-base border-l-4 border-[#139E1C] pl-3">{t('knowledgeBase')}</h3>
            <button
              onClick={() => navigate('/farmer/knowledge')}
              className="text-xs text-[#139E1C] font-bold flex items-center bg-green-50 px-3 py-1 rounded-full"
            >
              {t('viewAll')} <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {diseases.map((disease) => (
              <div
                key={disease.id}
                onClick={() => navigate('/farmer/knowledge')}
                className="flex items-center gap-3 p-2.5 hover:bg-green-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-green-100 active:scale-[0.98]"
              >
                <div className="w-14 h-14 bg-gray-200 rounded-xl shrink-0 overflow-hidden shadow-sm relative">
                  <img src={disease.imageUrl} alt={disease.name} className="w-full h-full object-cover" />
                  <span className={`absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border-2 border-white shadow ${DISEASE_DOT[disease.id] ?? 'bg-gray-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{disease.name}</p>
                  <p className="text-xs text-[#139E1C] font-medium truncate">{disease.localName || 'Common Rice Disease'}</p>
                </div>
                <ChevronRight size={16} className="text-gray-300 shrink-0" />
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Advisory Detail Modal */}
      {selectedAdvisory && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center" onClick={() => setSelectedAdvisory(null)}>
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className={`p-5 text-white ${selectedAdvisory.isUrgent ? '' : ''}`}
              style={{background: selectedAdvisory.isUrgent ? 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)' : 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)'}}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    {selectedAdvisory.isUrgent ? <AlertTriangle size={20} /> : <Bell size={20} />}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      {selectedAdvisory.isUrgent ? 'Urgent Advisory' : 'LGU Advisory'}
                    </p>
                    <h3 className="font-black text-lg leading-tight">{selectedAdvisory.title}</h3>
                  </div>
                </div>
                <button onClick={() => setSelectedAdvisory(null)} className="bg-white/20 p-1.5 rounded-full">
                  <X size={16} />
                </button>
              </div>
            </div>
            {/* Modal body */}
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-400 font-medium">
                {new Date(selectedAdvisory.date).toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                {' • '}
                {new Date(selectedAdvisory.date).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-gray-700 text-sm leading-relaxed">{selectedAdvisory.content}</p>
              {selectedAdvisory.targetBarangay && (
                <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-xl">
                  <span className="text-[#139E1C] font-bold text-xs">📍 Target Area:</span>
                  <span className="text-gray-700 text-xs">{selectedAdvisory.targetBarangay}</span>
                </div>
              )}
              <button
                onClick={() => setSelectedAdvisory(null)}
                className="w-full py-3 bg-[#139E1C] text-white font-bold rounded-xl mt-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

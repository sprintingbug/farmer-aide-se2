import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Wind,
  Droplets,
  MapPin,
  Newspaper,
  Thermometer,
  ShieldAlert,
  Umbrella,
  ExternalLink,
  RotateCcw,
  Search,
  ChevronDown,
  X,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getWeatherData, getWeatherNews } from '../../services/mockService';
import { useAuth } from '../../context/AuthContext';

const FARMING_TIPS = [
  {
    id: 'tip-1',
    title: 'Optimal Water Level for Vegetative Stage',
    source: 'PhilRice Advisory',
    date: 'Always relevant',
    imageUrl: null,
    content: 'Maintain a water depth of 2–5 cm during the vegetative stage (transplanting to panicle initiation). Alternate wetting and drying (AWD) saves up to 30% irrigation water without reducing yield. Install a field water tube to monitor soil moisture — irrigate when water level drops 15 cm below soil surface.',
    url: null,
  },
  {
    id: 'tip-2',
    title: 'Right Time to Apply Basal Fertilizer',
    source: 'DA-PhilRice',
    date: 'Always relevant',
    imageUrl: null,
    content: 'Apply basal fertilizer (complete fertilizer 14-14-14) at transplanting or 1–3 days after transplanting. Incorporate into the soil rather than broadcasting on the water surface to reduce nutrient loss. Follow the Fertilizer Recommendation Guide (FRG) based on your soil type — over-applying nitrogen increases disease susceptibility and lodging.',
    url: null,
  },
  {
    id: 'tip-3',
    title: 'How to Identify Early Signs of Rice Blast',
    source: 'Farmer Aide Knowledge Base',
    date: 'Always relevant',
    imageUrl: null,
    content: 'Rice Blast (Abab) first appears as small water-soaked spots on leaves that enlarge into diamond or spindle-shaped lesions with grey centers and brown margins. Check leaves early in the morning when dew is present. If more than 5% of leaves in your field show lesions, start fungicide application immediately. Tricyclazole and azoxystrobin are effective options.',
    url: null,
  },
  {
    id: 'tip-4',
    title: 'Synchronous Planting to Break Pest Cycles',
    source: 'PRDP Advisory',
    date: 'Always relevant',
    imageUrl: null,
    content: 'Plant your rice within 2–3 weeks of your neighbors in the same irrigation block. Synchronous planting is one of the most effective ways to reduce Green Leafhopper (GLH) and Tungro Virus pressure. It denies pests a continuous supply of young host plants. Coordinate with your barangay agricultural technician (BAT) for the recommended planting window in your area.',
    url: null,
  },
  {
    id: 'tip-5',
    title: 'Preparing Your Field After Harvest',
    source: 'DA Extension',
    date: 'Always relevant',
    imageUrl: null,
    content: 'Plow and incorporate rice straw into the soil within 2 weeks after harvest. This recycles nutrients and reduces the habitat of stem borers and black bugs. Allow at least a 2-week fallow period before land preparation for the next crop. If the previous crop was diseased, drain and dry the field completely before re-flooding to break pathogen cycles.',
    url: null,
  },
];

export const WeatherPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [weather, setWeather] = useState<any>(null);
  const [news, setNews] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('cached_news') || '[]'); } catch { return []; }
  });
  const [newsCached, setNewsCached] = useState<boolean>(() => !!localStorage.getItem('cached_news'));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);

  // 🔍 Search-related state
  const [searchInput, setSearchInput] = useState('');
  const [activeLocation, setActiveLocation] = useState<string | undefined>(undefined);
  const [showAllPests, setShowAllPests] = useState(false);

  // 🔐 Official fallback news (no 404s)
  const fallbackNews: any[] = [
    {
      id: 'pagasa-main',
      source: 'PAGASA',
      title: 'Official PAGASA weather forecasts and advisories',
      summary:
        'View the latest weather forecasts, warnings, and advisories from DOST-PAGASA.',
      date: 'Live',
      url: 'https://www.pagasa.dost.gov.ph/',
    },
    {
      id: 'gma-weather-tracking',
      source: 'GMA Weather',
      title: 'GMA Integrated News Weather Center',
      summary:
        'Track the latest weather updates and tropical cyclone bulletins, sourced from PAGASA.',
      date: 'Live',
      url: 'https://www.gmanetwork.com/news/tracking/weather/',
    },
    {
      id: 'da-main',
      source: 'Philippine Agriculture',
      title: 'Department of Agriculture – official updates',
      summary:
        'Announcements and policy updates from the Department of Agriculture that affect farmers nationwide.',
      date: 'Live',
      url: 'https://www.da.gov.ph/',
    },
    {
      id: 'philrice-main',
      source: 'Philippine Agriculture',
      title: 'DA-PhilRice – rice research & technologies',
      summary:
        'Research, technologies, and advisories from DA-PhilRice to help rice farmers improve yield and resilience.',
      date: 'Live',
      url: 'https://www.philrice.gov.ph/',
    },
  ];

  const allowedDomains = [
    'pagasa.dost.gov.ph',
    'gmanetwork.com',
    'da.gov.ph',
    'philrice.gov.ph',
  ];

  // Helper: derive default location from user profile
  const getDefaultLocationFromUser = (): string | undefined => {
    if (user?.barangay && user?.municipality) {
      return `${user.barangay}, ${user.municipality}`;
    } else if (user?.municipality) {
      return user.municipality;
    }
    return undefined;
  };

  // 🔁 Shared loader for initial load + refresh + search
  const loadData = async (isRefresh = false, overrideLocation?: string) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      // Decide which location to use:
      // 1) explicit override (search)
      // 2) last active location
      // 3) user profile (barangay/municipality)
      let locationQuery: string | undefined =
        overrideLocation?.trim() ||
        activeLocation ||
        getDefaultLocationFromUser();

      const weatherData = await getWeatherData(locationQuery);
      let newsData: any[] = await getWeatherNews();

      const FARMING_KEYWORDS = [
        'farm', 'farmer', 'farming', 'agriculture', 'agricultural', 'crop', 'harvest',
        'rice', 'palay', 'magsasaka', 'fertilizer', 'pesticide', 'irrigation', 'plant',
        'soil', 'seed', 'pest', 'disease', 'yield', 'production', 'food security',
        'philrice', 'da-philrice', 'department of agriculture', 'bureau of agriculture',
        'agri', 'livestock', 'fishery', 'rural', 'field', 'grain', 'paddock',
      ];

      const isFarmingRelated = (item: any): boolean => {
        const text = `${item.title || ''} ${item.summary || ''} ${item.content || ''}`.toLowerCase();
        return FARMING_KEYWORDS.some(kw => text.includes(kw));
      };

      // Keep articles that have a title + source AND are farming-related
      const cleanNews = (Array.isArray(newsData) ? newsData : []).filter(
        item => item?.title && item?.source && isFarmingRelated(item)
      );

      const finalNews = cleanNews.length ? cleanNews : fallbackNews;

      // Persist to localStorage so it's available next time offline
      localStorage.setItem('cached_news', JSON.stringify(finalNews));

      setWeather(weatherData);
      setNews(finalNews);
      setNewsCached(false);

      // Update activeLocation: use the query we used, or fall back to API-reported name
      if (locationQuery) {
        setActiveLocation(locationQuery);
      } else if (weatherData?.name) {
        setActiveLocation(weatherData.name);
      }
    } catch (err) {
      console.error('Failed to load weather/news:', err);
      // If we have cached news from a previous session, keep showing it
      const cached = localStorage.getItem('cached_news');
      if (cached) {
        try { setNews(JSON.parse(cached)); setNewsCached(true); } catch {}
      }
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  // ▶️ Initial load
  useEffect(() => {
    // Reset activeLocation when user profile changes
    setActiveLocation(undefined);
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const getPestRisks = (weather: any) => {
    if (!weather) return [];
    const temp: number = weather.main.temp;
    const humidity: number = weather.main.humidity;
    const windSpeed: number = weather.wind?.speed ?? 0;
    const hasRain = !!weather.rain;
    const isOvercast = weather.weather?.[0]?.description?.toLowerCase().includes('cloud') ||
                       weather.weather?.[0]?.description?.toLowerCase().includes('overcast');

    type Level = 'High' | 'Medium' | 'Low';
    const style: Record<Level, { color: string; bg: string }> = {
      High:   { color: 'text-red-600',    bg: 'bg-red-50 border border-red-100' },
      Medium: { color: 'text-orange-600', bg: 'bg-orange-50 border border-orange-100' },
      Low:    { color: 'text-green-600',  bg: 'bg-green-50 border border-green-100' },
    };

    const score = (level: Level) => ({ High: 3, Medium: 2, Low: 1 }[level]);

    const assess = (): { name: string; level: Level; note: string }[] => [
      // Rice Blast — favors high humidity + moderate-warm temp + cloudy/rainy
      {
        name: 'Rice Blast',
        level: humidity > 85 && temp >= 24 && temp <= 30 && (hasRain || isOvercast)
          ? 'High'
          : humidity > 75 && temp >= 22 && temp <= 32
          ? 'Medium'
          : 'Low',
        note: 'Spores spread in humid, cloudy conditions.',
      },
      // Sheath Blight — favors very high humidity + high temp
      {
        name: 'Sheath Blight',
        level: humidity > 85 && temp > 28
          ? 'High'
          : humidity > 75 && temp > 25
          ? 'Medium'
          : 'Low',
        note: 'Thrives in warm, wet canopy conditions.',
      },
      // Brown Planthopper — favors high temp + high humidity + calm wind
      {
        name: 'Brown Planthopper',
        level: temp > 28 && humidity > 80 && windSpeed < 3
          ? 'High'
          : temp > 25 && humidity > 70
          ? 'Medium'
          : 'Low',
        note: 'Calm hot weather encourages population buildup.',
      },
      // Stem Borer — favors warm humid conditions
      {
        name: 'Stem Borer',
        level: temp > 26 && humidity > 75
          ? 'Medium'
          : temp > 30 || humidity < 60
          ? 'Low'
          : 'Medium',
        note: 'Moths lay eggs on leaves during warm nights.',
      },
      // Bacterial Leaf Blight — favors recent rain + high humidity + strong wind
      {
        name: 'Bacterial Leaf Blight',
        level: hasRain && humidity > 80 && windSpeed > 4
          ? 'High'
          : humidity > 80 && (hasRain || windSpeed > 3)
          ? 'Medium'
          : 'Low',
        note: 'Rain and wind spread bacteria through wounds.',
      },
      // Tungro Virus (via Green Leafhopper) — favors hot dry conditions
      {
        name: 'Tungro Virus',
        level: temp > 30 && humidity < 70 && !hasRain
          ? 'High'
          : temp > 27 && humidity < 80
          ? 'Medium'
          : 'Low',
        note: 'Leafhoppers are more active in hot, dry weather.',
      },
    ];

    return assess()
      .map(r => ({ ...r, ...style[r.level] }))
      .sort((a, b) => score(b.level as Level) - score(a.level as Level));
  };

  // ✅ Manual refresh handler (uses last activeLocation or profile)
  const handleRefresh = () => {
    if (!refreshing) {
      loadData(true);
    }
  };

  // 🔍 Handle search submit
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = searchInput.trim();
    if (!value) return;
    loadData(false, value);
  };

  if (loading || !weather) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#139E1C]"></div>
      </div>
    );
  }

  const pestRisks = getPestRisks(weather);
  const highRisks = pestRisks.filter((p: any) => p.level === 'High');
  const otherRisks = pestRisks.filter((p: any) => p.level !== 'High');

  // Build dynamic Windy URL using coordinates if available
  const windySrc =
    weather?.coord?.lat && weather?.coord?.lon
      ? `https://embed.windy.com/embed2.html?${weather.coord.lat},${weather.coord.lon},8`
      : 'https://embed.windy.com/embed2.html?14.6,121.0,6';

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div
        className="sticky top-0 z-30 shadow-md"
        style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="bg-white/20 p-2 rounded-xl"
            >
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div>
              <h1 className="font-black text-xl text-white">Weather & Advisory</h1>
              <p className="text-green-100 text-xs font-medium">
                {weather?.name ?? 'Loading...'}
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-white/20 p-2 rounded-xl disabled:opacity-50"
            aria-label="Refresh"
          >
            {refreshing ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <RotateCcw size={20} className="text-white" />
            )}
          </button>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* 🔍 Search bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-2"
        >
          <div className="flex items-center flex-1 bg-gray-50 rounded-lg px-2">
            <Search size={16} className="text-gray-400 mr-1" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search location (e.g., Bay, Laguna)"
              className="w-full bg-transparent text-sm outline-none py-2"
            />
          </div>
          <button
            type="submit"
            className="text-xs font-semibold bg-[#139E1C] text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Search
          </button>
        </form>
        {activeLocation && activeLocation !== weather.name && (
          <p className="text-[11px] text-gray-500 ml-1 -mt-2">
            Showing weather for <span className="font-semibold">{weather.name}</span> ({activeLocation})
          </p>
        )}

        {/* Main Weather Card */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-2xl p-6 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/20 rounded-full -mr-10 -mt-10 blur-xl"></div>

          <div className="flex justify-between items-start relative z-10">
            <div>
              <div className="flex items-center text-blue-100 text-sm mb-1">
                <MapPin size={14} className="mr-1" />
                {weather.name}
              </div>
              <h2 className="text-4xl font-bold">{weather.main.temp}°C</h2>
              <p className="text-lg font-medium">
                {weather.weather[0].description}
              </p>
            </div>
            <img
              src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
              alt="weather icon"
              className="w-20 h-20 bg-white/20 rounded-full shadow-sm backdrop-blur-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6 relative z-10">
            <div className="bg-white/20 backdrop-blur-md rounded-lg p-3 text-center">
              <Droplets size={20} className="mx-auto mb-1 text-blue-100" />
              <span className="text-xs block opacity-80">Humidity</span>
              <span className="font-bold text-sm">
                {weather.main.humidity}%
              </span>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-lg p-3 text-center">
              <Wind size={20} className="mx-auto mb-1 text-blue-100" />
              <span className="text-xs block opacity-80">Wind</span>
              <span className="font-bold text-sm">{weather.wind.speed} m/s</span>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-lg p-3 text-center">
              <Thermometer size={20} className="mx-auto mb-1 text-blue-100" />
              <span className="text-xs block opacity-80">Feels Like</span>
              <span className="font-bold text-sm">
                {weather.main.feels_like}°C
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Weather Map (Windy embed) */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center">
            <MapPin size={18} className="mr-2 text-[#139E1C]" /> Weather Map
          </h3>

          <div className="w-full h-64 rounded-lg overflow-hidden border border-gray-200">
            <iframe
              title="Interactive Weather Map"
              src={windySrc}
              className="w-full h-full"
              style={{ border: '0' }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <p className="text-[10px] text-gray-400 mt-1 text-right">
            Data & map by windy.com
          </p>

          <p className="text-xs text-gray-500 mt-2 text-center">
            Zoom and drag the map to see rainfall, wind and other weather layers
            over your area.
          </p>
        </div>

        {/* Pest Risk Analysis */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-1 flex items-center">
            <ShieldAlert size={18} className="mr-2 text-orange-500" /> Potential Pest Risks
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Based on current humidity ({weather.main.humidity}%), temperature ({weather.main.temp}°C), and wind ({weather.wind.speed} m/s).
          </p>

          <div className="space-y-2">
            {/* Always-visible: High risk pests */}
            {highRisks.length === 0 ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-100">
                <span className="text-green-600 text-sm font-bold">✓</span>
                <p className="text-sm text-green-700 font-medium">No high-risk pests under current conditions.</p>
              </div>
            ) : (
              highRisks.map((pest: any, idx: number) => (
                <div key={idx} className={`flex items-center justify-between p-3 rounded-xl ${pest.bg}`}>
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="font-bold text-gray-800 text-sm">{pest.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{pest.note}</p>
                  </div>
                  <span className={`text-xs font-black px-2.5 py-1 rounded-full shrink-0 ${pest.color} bg-white/70`}>
                    {pest.level}
                  </span>
                </div>
              ))
            )}

            {/* Collapsed: Medium + Low risk pests */}
            {showAllPests && otherRisks.map((pest: any, idx: number) => (
              <div key={idx} className={`flex items-center justify-between p-3 rounded-xl ${pest.bg}`}>
                <div className="flex-1 min-w-0 mr-3">
                  <p className="font-bold text-gray-800 text-sm">{pest.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{pest.note}</p>
                </div>
                <span className={`text-xs font-black px-2.5 py-1 rounded-full shrink-0 ${pest.color} bg-white/70`}>
                  {pest.level}
                </span>
              </div>
            ))}
          </div>

          {otherRisks.length > 0 && (
            <button
              onClick={() => setShowAllPests(v => !v)}
              className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 py-2 border border-gray-200 rounded-xl bg-gray-50 transition-colors"
            >
              <ChevronDown size={14} className={`transition-transform ${showAllPests ? 'rotate-180' : ''}`} />
              {showAllPests
                ? 'Show less'
                : `Show ${otherRisks.length} lower-risk pest${otherRisks.length !== 1 ? 's' : ''}`}
            </button>
          )}
        </div>

        {/* Typhoon Preparation */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
          <div className="flex items-center mb-3">
            <Umbrella size={20} className="text-blue-600 mr-2" />
            <h3 className="font-bold text-blue-800">Typhoon Preparedness</h3>
          </div>

          <div className="space-y-2">
            <div className="flex items-start">
              <input
                type="checkbox"
                className="mt-1 mr-3 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-blue-800">
                Clear drainage canals (imburnal/kanal) to prevent flooding.
              </span>
            </div>
            <div className="flex items-start">
              <input
                type="checkbox"
                className="mt-1 mr-3 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-blue-800">
                Secure farm equipment and store harvested crops in dry areas.
              </span>
            </div>
            <div className="flex items-start">
              <input
                type="checkbox"
                className="mt-1 mr-3 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-blue-800">
                Monitor local radio/news for PAGASA updates.
              </span>
            </div>
          </div>
        </div>

        {/* Agriculture News — top 3 only */}
        {news.length > 0 && (
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <Newspaper size={18} className="mr-2 text-[#139E1C]" /> Agriculture News
              </h3>
              {newsCached && (
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                  Cached · Offline
                </span>
              )}
            </div>
            <div className="space-y-3">
              {news.slice(0, 3).map((item: any) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedArticle(item)}
                  className="w-full text-left rounded-xl overflow-hidden border border-gray-100 hover:border-green-200 hover:shadow-md transition-all active:scale-95"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="w-full h-36 object-cover"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  <div className="p-3">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[10px] font-bold text-[#139E1C] bg-green-50 px-2 py-0.5 rounded-full">
                        {item.source}
                      </span>
                      <span className="text-[10px] text-gray-400">{item.date}</span>
                    </div>
                    <h4 className="font-bold text-gray-800 text-sm leading-snug mb-1">{item.title}</h4>
                    {item.summary && (
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{item.summary}</p>
                    )}
                    <span className="text-[10px] font-bold text-[#139E1C] mt-2 block">Tap to read →</span>
                  </div>
                </button>
              ))}
            </div>

          </div>
        )}

        {/* Read More — between news and farming tips */}
        {news.length > 0 && (
          <button
            onClick={() => navigate('/farmer/agri-news')}
            className="w-full flex items-center justify-center gap-2 py-3.5 border-2 border-[#139E1C] text-[#139E1C] font-bold rounded-xl hover:bg-green-50 transition-colors active:scale-95 bg-white shadow-sm"
          >
            <Newspaper size={16} /> Read More Agriculture News <ChevronRight size={16} />
          </button>
        )}

        {/* Farming Tips (always available, offline-friendly) */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-1 flex items-center">
            <BookOpen size={18} className="mr-2 text-[#139E1C]" /> Farming Tips & Advisories
          </h3>
          <p className="text-xs text-gray-400 mb-4">Always available — no internet required</p>
          <div className="space-y-3">
            {FARMING_TIPS.map(tip => (
              <button
                key={tip.id}
                onClick={() => setSelectedArticle(tip)}
                className="w-full text-left p-4 rounded-xl border border-gray-100 bg-gray-50 hover:border-green-200 hover:bg-green-50 transition-all active:scale-95"
              >
                <span className="text-[10px] font-bold text-[#139E1C] bg-green-100 px-2 py-0.5 rounded-full">
                  {tip.source}
                </span>
                <h4 className="font-bold text-gray-800 text-sm mt-2 leading-snug">{tip.title}</h4>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">{tip.content}</p>
                <span className="text-[10px] font-bold text-[#139E1C] mt-2 block">Tap to read →</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* In-App Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center sm:items-center"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col animate-fade-in-up"
            onClick={e => e.stopPropagation()}
          >
            {selectedArticle.imageUrl && (
              <div className="relative h-48 shrink-0 overflow-hidden">
                <img
                  src={selectedArticle.imageUrl}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="absolute top-3 right-3 bg-black/40 p-1.5 rounded-full"
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!selectedArticle.imageUrl && (
                <div className="flex justify-end">
                  <button onClick={() => setSelectedArticle(null)} className="p-1.5 bg-gray-100 rounded-full">
                    <X size={16} className="text-gray-500" />
                  </button>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-[#139E1C] bg-green-50 px-2.5 py-1 rounded-full">
                  {selectedArticle.source}
                </span>
                <span className="text-[10px] text-gray-400">{selectedArticle.date}</span>
              </div>
              <h2 className="font-black text-gray-900 text-lg leading-tight">{selectedArticle.title}</h2>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {selectedArticle.content || selectedArticle.summary || 'No additional content available.'}
              </p>
              <div className="space-y-2 pt-2">
                {selectedArticle.url && (
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#139E1C] text-white font-bold rounded-xl shadow-md"
                    style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.35)' }}
                  >
                    <ExternalLink size={16} /> Read Full Article
                  </a>
                )}
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="w-full py-3 border-2 border-gray-200 text-gray-700 font-bold rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

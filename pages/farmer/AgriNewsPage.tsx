import React, { useEffect, useState } from 'react';
import { ArrowLeft, Newspaper, X, ExternalLink, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getWeatherNews } from '../../services/mockService';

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

export const AgriNewsPage: React.FC = () => {
  const navigate = useNavigate();

  const [news, setNews] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('cached_news') || '[]'); } catch { return []; }
  });
  const [newsCached, setNewsCached] = useState(() => !!localStorage.getItem('cached_news'));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);

  const fetchNews = async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const raw: any[] = await getWeatherNews();
      const filtered = raw.filter(item => item?.title && item?.source && isFarmingRelated(item));
      const finalNews = filtered.length ? filtered : [];
      localStorage.setItem('cached_news', JSON.stringify(finalNews));
      setNews(finalNews);
      setNewsCached(false);
    } catch {
      const cached = localStorage.getItem('cached_news');
      if (cached) {
        try { setNews(JSON.parse(cached)); setNewsCached(true); } catch {}
      }
    } finally {
      isRefresh ? setRefreshing(false) : setLoading(false);
    }
  };

  useEffect(() => { fetchNews(); }, []);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div
        className="sticky top-0 z-30 shadow-md"
        style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="bg-white/20 p-2 rounded-xl">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div>
              <h1 className="font-black text-xl text-white">Agriculture News</h1>
              <p className="text-green-100 text-xs font-medium">
                {newsCached ? 'Showing cached articles' : `${news.length} articles loaded`}
              </p>
            </div>
          </div>
          <button
            onClick={() => fetchNews(true)}
            disabled={refreshing}
            className="bg-white/20 p-2 rounded-xl disabled:opacity-50"
          >
            {refreshing
              ? <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <RotateCcw size={20} className="text-white" />}
          </button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Live News */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800 flex items-center gap-2">
              <Newspaper size={17} className="text-[#139E1C]" /> Latest News
            </h2>
            {newsCached && (
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                Cached · Offline
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="bg-white rounded-xl overflow-hidden border border-gray-100">
                  <div className="h-36 bg-gray-200 animate-pulse" />
                  <div className="p-3 space-y-2">
                    <div className="h-3 bg-gray-200 animate-pulse rounded w-1/3" />
                    <div className="h-4 bg-gray-200 animate-pulse rounded w-full" />
                    <div className="h-3 bg-gray-200 animate-pulse rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : news.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
              <Newspaper size={36} className="text-gray-300 mx-auto mb-3" />
              <p className="font-bold text-gray-500">No news available right now</p>
              <p className="text-xs text-gray-400 mt-1">Check your connection and try refreshing</p>
            </div>
          ) : (
            <div className="space-y-3">
              {news.map((item: any) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedArticle(item)}
                  className="w-full text-left rounded-xl overflow-hidden border border-gray-100 bg-white hover:border-green-200 hover:shadow-md transition-all active:scale-95"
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
          )}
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

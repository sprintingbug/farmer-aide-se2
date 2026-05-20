import React, { useState } from 'react';
import { ArrowLeft, Search, BookOpen, AlertTriangle, Hammer, Sprout, ChevronRight, X } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getDiseases } from '../../services/mockService';
import { DiseaseInfo } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Fungal:    { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  Bacterial: { bg: 'bg-red-100',    text: 'text-red-700',    border: 'border-red-200' },
  Viral:     { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  Pest:      { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200' },
  Nematode:  { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
  Complex:   { bg: 'bg-gray-100',   text: 'text-gray-600',   border: 'border-gray-200' },
};

const DISEASE_CATEGORY: Record<string, string> = {
  'd1':  'Fungal',
  'd2':  'Bacterial',
  'd3':  'Viral',
  'd4':  'Pest',
  'd5':  'Pest',
  'd6':  'Fungal',
  'd7':  'Viral',
  'd8':  'Fungal',
  'd9':  'Fungal',
  'd10': 'Pest',
  'd11': 'Pest',
  'd12': 'Pest',
  'd13': 'Nematode',
  'd14': 'Fungal',
  'd15': 'Fungal',
  'd16': 'Complex',
};

const ALL_CATEGORIES = ['All', 'Fungal', 'Bacterial', 'Viral', 'Pest', 'Nematode', 'Complex'] as const;
type CategoryFilter = typeof ALL_CATEGORIES[number];

export const KnowledgeBase: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const diseases = getDiseases(language);
  const [searchTerm, setSearchTerm] = useState(() => (location.state as any)?.search || '');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseInfo | null>(null);

  const filteredDiseases = diseases.filter(d => {
    const matchSearch =
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.localName && d.localName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchCat = categoryFilter === 'All' || DISEASE_CATEGORY[d.id] === categoryFilter;
    return matchSearch && matchCat;
  });

  const getCat = (id: string) => DISEASE_CATEGORY[id] ?? 'Complex';
  const getCatStyle = (id: string) => CATEGORY_COLORS[getCat(id)];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div
        className="sticky top-0 z-30 shadow-md"
        style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}
      >
        <div className="flex items-center gap-3 px-4 py-4">
          <button
            onClick={selectedDisease ? () => setSelectedDisease(null) : () => navigate(-1)}
            className="bg-white/20 p-2 rounded-xl"
          >
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div>
            <h1 className="font-black text-xl text-white">
              {selectedDisease ? selectedDisease.name : 'Knowledge Base'}
            </h1>
            {!selectedDisease && (
              <p className="text-green-100 text-xs font-medium">
                {diseases.length} rice diseases & pests
              </p>
            )}
          </div>
        </div>
      </div>

      {selectedDisease ? (
        // ── DETAIL VIEW ──
        <div className="animate-fade-in-up pb-8">
          {/* Hero image */}
          <div className="h-56 w-full bg-gray-200 relative overflow-hidden">
            <img
              src={selectedDisease.imageUrl}
              alt={selectedDisease.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 flex justify-between items-end">
              <div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full mb-1 inline-block ${getCatStyle(selectedDisease.id).bg} ${getCatStyle(selectedDisease.id).text}`}>
                  {getCat(selectedDisease.id)}
                </span>
                <h2 className="text-2xl font-black text-white leading-tight">{selectedDisease.name}</h2>
                {selectedDisease.localName && (
                  <p className="text-white/80 text-sm font-medium mt-0.5">{selectedDisease.localName}</p>
                )}
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-orange-50">
                <AlertTriangle size={16} className="text-orange-500" />
                <h3 className="font-black text-orange-700 text-sm uppercase tracking-wide">Symptoms</h3>
              </div>
              <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-line p-5">
                {selectedDisease.symptoms}
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-blue-50">
                <Sprout size={16} className="text-blue-500" />
                <h3 className="font-black text-blue-700 text-sm uppercase tracking-wide">Causes</h3>
              </div>
              <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-line p-5">
                {selectedDisease.causes}
              </p>
            </div>

            <div className="bg-green-50 rounded-2xl shadow-sm border border-green-100 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-green-100">
                <Hammer size={16} className="text-[#139E1C]" />
                <h3 className="font-black text-[#139E1C] text-sm uppercase tracking-wide">Control & Management</h3>
              </div>
              <p className="text-gray-700 leading-relaxed text-sm whitespace-pre-line p-5">
                {selectedDisease.control}
              </p>
            </div>

            <button
              onClick={() => setSelectedDisease(null)}
              className="w-full py-3.5 bg-[#139E1C] text-white font-bold rounded-xl shadow-md"
              style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.35)' }}
            >
              Back to List
            </button>
          </div>
        </div>
      ) : (
        // ── LIST VIEW ──
        <div className="p-4 space-y-3 mt-1 animate-fade-in-up">
          {/* Category filter pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {ALL_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 text-[11px] font-black px-3.5 py-1.5 rounded-full border transition-all ${
                  categoryFilter === cat
                    ? 'bg-[#139E1C] text-white border-[#139E1C] shadow-sm'
                    : 'bg-white text-gray-500 border-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or local name..."
              className="w-full pl-10 pr-10 py-3 bg-white rounded-2xl border border-gray-200 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#139E1C] focus:border-[#139E1C]"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-3.5 text-gray-400"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {filteredDiseases.length === 0 ? (
            <div className="text-center py-20 flex flex-col items-center gap-3">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <BookOpen size={28} className="text-[#139E1C]" />
              </div>
              <p className="font-bold text-gray-600">No results for "{searchTerm}"</p>
              <p className="text-gray-400 text-sm">Try a different name or local name</p>
            </div>
          ) : (
            filteredDiseases.map(disease => {
              const catStyle = getCatStyle(disease.id);
              const cat = getCat(disease.id);
              return (
                <button
                  key={disease.id}
                  onClick={() => setSelectedDisease(disease)}
                  className="w-full text-left bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center overflow-hidden active:scale-95 transition-transform"
                >
                  <div className="w-24 h-24 bg-gray-200 shrink-0 overflow-hidden">
                    <img
                      src={disease.imageUrl}
                      alt={disease.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 px-4 py-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-black text-gray-900 text-sm leading-tight">{disease.name}</h3>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0 ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}>
                        {cat.toUpperCase()}
                      </span>
                    </div>
                    {disease.localName && (
                      <p className="text-xs text-[#139E1C] font-semibold mt-0.5">{disease.localName}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">{disease.symptoms}</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 shrink-0 mr-3" />
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

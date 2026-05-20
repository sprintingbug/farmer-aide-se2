import React, { useState } from 'react';
import { ArrowLeft, FlaskConical, X, PlayCircle, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function toEmbedUrl(url: string): string | null {
  try {
    const y = new URL(url);
    if (y.hostname.includes('youtube.com') && y.searchParams.get('v'))
      return `https://www.youtube.com/embed/${y.searchParams.get('v')}`;
    if (y.hostname.includes('youtu.be'))
      return `https://www.youtube.com/embed/${y.pathname.replace('/', '')}`;
    if (y.pathname.includes('/embed/')) return url;
    return null;
  } catch { return null; }
}

type ChemType = 'Fungicide' | 'Insecticide' | 'Herbicide' | 'Fertilizer';

interface Chemical {
  id: string;
  name: string;
  type: ChemType;
  activeIngredient: string;
  purpose: string;
  application: string;
  caution: string;
  useModerately: boolean;
  imageUrl: string;
  videoUrl?: string;
}

const TYPE_STYLES: Record<ChemType, { bg: string; text: string; border: string; lb: string; gradient: string }> = {
  Fungicide:   { bg: 'bg-orange-50',  text: 'text-orange-700', border: 'border-orange-200', lb: 'border-l-orange-400', gradient: 'from-orange-500 to-orange-600' },
  Insecticide: { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    lb: 'border-l-red-400',    gradient: 'from-red-500 to-red-600' },
  Herbicide:   { bg: 'bg-teal-50',    text: 'text-teal-700',   border: 'border-teal-200',   lb: 'border-l-teal-400',   gradient: 'from-teal-500 to-teal-600' },
  Fertilizer:  { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200',   lb: 'border-l-blue-400',   gradient: 'from-blue-500 to-blue-600' },
};

const FILTER_TYPES: (ChemType | 'All')[] = ['All', 'Fungicide', 'Insecticide', 'Herbicide', 'Fertilizer'];

const chemicals: Chemical[] = [
  {
    id: 'chem-1', name: 'Mancozeb', type: 'Fungicide',
    activeIngredient: 'Manganese ethylenebisdithiocarbamate',
    purpose: 'Helps protect rice leaves from fungal diseases such as leaf blast and leaf spot.',
    application: 'Apply as a protective spray before heavy rains or when disease pressure is expected. Follow label rate per hectare.',
    caution: 'Avoid continuous repeated use on the same field. Rotate with other fungicides to prevent resistance and reduce residues.',
    useModerately: true,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS2dXXEaRv-cctDsQeL_nr3Pe6NQBxshM-1UYIzW2tMh65oYY1Cab-J2mo8fI9A1hwVeui04hw6aTPCFCUbfg-L8iSiqwOolkWfwmhExjs&s=10',
    videoUrl: 'https://youtu.be/ZiY9Iu4Iiq4?si=roQBmrlMCzoeE_4L',
  },
  {
    id: 'chem-2', name: 'Lambda-cyhalothrin', type: 'Insecticide',
    activeIngredient: 'Pyrethroid insecticide',
    purpose: 'Controls stem borers, leaf folders and other chewing insects that damage rice plants.',
    application: 'Apply only when economic threshold level is reached. Do not spray on windy days.',
    caution: 'Highly toxic to aquatic organisms and beneficial insects. Use only when necessary and avoid spraying near fish ponds or waterways.',
    useModerately: true,
    imageUrl: 'https://www.pomais.com/wp-content/uploads/2024/12/Lambda-cyhalothrin10EC-.webp',
    videoUrl: 'https://youtu.be/3AvVGm7DcDo?si=_2X9N5qKARYcT2Yc',
  },
  {
    id: 'chem-3', name: 'Urea (46-0-0)', type: 'Fertilizer',
    activeIngredient: 'Nitrogen (N)',
    purpose: 'Provides nitrogen to support vigorous growth and greening of rice plants, especially during early tillering.',
    application: 'Broadcast or incorporate in split applications based on recommended nutrient management for your area.',
    caution: 'Over-application can cause lodging, excessive leaf growth, and increase disease and pest pressure.',
    useModerately: true,
    imageUrl: 'https://m.media-amazon.com/images/I/71pEh2ufcvL._SL1500_.jpg',
    videoUrl: 'https://youtu.be/i3dYLbIwdxw?si=kfjBYheK23w8t8QA',
  },
  {
    id: 'chem-4', name: 'Glyphosate', type: 'Herbicide',
    activeIngredient: 'Glyphosate isopropylamine salt',
    purpose: 'Used to control weeds before land preparation and planting.',
    application: 'Apply as directed spray on actively growing weeds before transplanting or direct seeding. Avoid contact with rice plants.',
    caution: 'Do not spray on standing crops. Follow buffer zones and label directions carefully. Avoid overuse to prevent weed resistance.',
    useModerately: true,
    imageUrl: 'https://www.pomais.com/wp-content/uploads/2024/08/6-1.jpg',
    videoUrl: 'https://youtu.be/oMnrObGsZZE?si=lyepVTiDsrXYTHgM',
  },
  {
    id: 'chem-5', name: 'Zinc Sulfate', type: 'Fertilizer',
    activeIngredient: 'ZnSO₄·7H₂O',
    purpose: 'Corrects zinc deficiency which shows as yellowing and stunting in young rice seedlings.',
    application: 'Broadcast on soil or apply as basal during land preparation at recommended rates from your local agri office.',
    caution: 'Use only when deficiency symptoms are observed or soil test recommends it. Excess zinc can affect other nutrients.',
    useModerately: false,
    imageUrl: 'https://images.pexels.com/photos/1170986/pexels-photo-1170986.jpeg?auto=compress&cs=tinysrgb&w=400',
    videoUrl: 'https://www.youtube.com/embed/i4xYeBu3hr0',
  },
  {
    id: 'chem-6', name: 'Bacillus thuringiensis (Bt)', type: 'Insecticide',
    activeIngredient: 'Bacillus thuringiensis spores and toxins',
    purpose: 'Biological control for caterpillars and leaf-feeding larvae while being safer for beneficial insects.',
    application: 'Spray on foliage when young larvae are actively feeding. Works best when applied early in infestation.',
    caution: 'Store properly and avoid mixing with strong chemical pesticides that may inactivate the bacteria.',
    useModerately: false,
    imageUrl: 'https://images.pexels.com/photos/8834666/pexels-photo-8834666.jpeg?auto=compress&cs=tinysrgb&w=400',
    videoUrl: 'https://www.youtube.com/embed/yk8zR0Q2aoQ',
  },
  {
    id: 'chem-7', name: 'Copper Oxychloride', type: 'Fungicide',
    activeIngredient: 'Copper oxychloride',
    purpose: 'Broad-spectrum fungicide used to protect rice and other crops against bacterial and fungal leaf diseases.',
    application: 'Apply as protective spray at early signs of disease or when conditions favor disease development.',
    caution: 'Excessive copper use can build up in soil. Avoid over-application and follow label limits.',
    useModerately: true,
    imageUrl: 'https://images.pexels.com/photos/5411577/pexels-photo-5411577.jpeg?auto=compress&cs=tinysrgb&w=400',
    videoUrl: 'https://www.youtube.com/embed/2Lj_fZPO9vI',
  },
  {
    id: 'chem-8', name: 'NPK 14-14-14', type: 'Fertilizer',
    activeIngredient: 'Balanced N-P-K blend',
    purpose: 'Provides a balanced supply of nitrogen, phosphorus, and potassium to support overall plant growth.',
    application: 'Apply as basal or early side-dress based on soil test and local fertilizer recommendations.',
    caution: 'Do not over-apply. Too much NPK can cause nutrient imbalance, salt stress, and environmental runoff.',
    useModerately: true,
    imageUrl: 'https://images.pexels.com/photos/1198507/pexels-photo-1198507.jpeg?auto=compress&cs=tinysrgb&w=400',
    videoUrl: 'https://www.youtube.com/embed/UmEytZX1T_g',
  },
];

export const ChemicalsPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedChemical, setSelectedChemical] = useState<Chemical | null>(null);
  const [activeFilter, setActiveFilter] = useState<ChemType | 'All'>('All');

  const filtered = activeFilter === 'All' ? chemicals : chemicals.filter(c => c.type === activeFilter);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 shadow-md" style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}>
        <div className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate(-1)} className="bg-white/20 p-2 rounded-xl">
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div>
            <h1 className="font-black text-xl text-white flex items-center gap-2">
              <FlaskConical size={20} /> Farm Chemicals
            </h1>
            <p className="text-green-100 text-xs font-medium">{chemicals.length} products · usage & safety guide</p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar">
          {FILTER_TYPES.map(ft => (
            <button
              key={ft}
              onClick={() => setActiveFilter(ft)}
              className={`shrink-0 text-[11px] font-black px-3.5 py-1.5 rounded-full transition-all ${
                activeFilter === ft
                  ? 'bg-white text-[#139E1C] shadow-sm'
                  : 'bg-white/20 text-white/80'
              }`}
            >
              {ft}
            </button>
          ))}
        </div>
      </div>

      {/* Warning banner */}
      <div className="mx-4 mt-3 mb-1 flex items-start gap-2 bg-orange-50 border border-orange-100 rounded-xl px-3 py-2.5">
        <AlertTriangle size={14} className="text-orange-500 shrink-0 mt-0.5" />
        <p className="text-[11px] text-orange-700 leading-relaxed">
          Always read and follow the product label. Use chemicals only when needed and consult your local agriculture office.
        </p>
      </div>

      {/* Chemical cards */}
      <div className="px-4 pb-4 space-y-2 mt-2">
        {filtered.map(chem => {
          const ts = TYPE_STYLES[chem.type];
          return (
            <button
              key={chem.id}
              onClick={() => setSelectedChemical(chem)}
              className={`w-full text-left p-3 rounded-xl border border-l-4 ${ts.border} ${ts.lb} ${ts.bg} flex items-start gap-3 active:scale-[0.98] transition-transform`}
            >
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-white shrink-0 shadow-sm border border-white">
                <img src={chem.imageUrl} alt={chem.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-0.5">
                  <p className="text-sm font-bold text-gray-900 leading-tight">{chem.name}</p>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0 ${ts.bg} ${ts.text} ${ts.border}`}>
                    {chem.type.toUpperCase()}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 truncate">{chem.activeIngredient}</p>
                <p className="text-[11px] text-gray-500 line-clamp-2 mt-1">{chem.purpose}</p>
                {chem.useModerately && (
                  <span className="inline-block mt-1.5 text-[9px] font-bold text-orange-600 bg-orange-100 border border-orange-200 px-2 py-0.5 rounded-full">
                    ⚠ Use Moderately
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail Modal */}
      {selectedChemical && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-end justify-center sm:items-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto relative">
            {/* Hero image with type gradient overlay */}
            <div className="relative h-44 w-full bg-gray-100 overflow-hidden">
              <img src={selectedChemical.imageUrl} alt={selectedChemical.name} className="w-full h-full object-cover" />
              <div className={`absolute inset-0 bg-gradient-to-t ${TYPE_STYLES[selectedChemical.type].gradient} opacity-70`} />
              <button
                onClick={() => setSelectedChemical(null)}
                className="absolute top-3 right-3 bg-black/30 backdrop-blur-sm p-1.5 rounded-full"
              >
                <X size={16} className="text-white" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <span className={`text-[9px] font-black px-2.5 py-1 rounded-full bg-white/90 ${TYPE_STYLES[selectedChemical.type].text} mb-1.5 inline-block`}>
                  {selectedChemical.type.toUpperCase()}
                </span>
                <h3 className="text-xl font-black text-white leading-tight">{selectedChemical.name}</h3>
                <p className="text-white/80 text-xs mt-0.5">{selectedChemical.activeIngredient}</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Video */}
              {selectedChemical.videoUrl && toEmbedUrl(selectedChemical.videoUrl) && (
                <div>
                  <p className="text-xs font-semibold text-gray-800 flex items-center gap-1 mb-2">
                    <PlayCircle size={14} className="text-red-500" /> Video Tutorial
                  </p>
                  <div className="rounded-xl overflow-hidden bg-black w-full h-48">
                    <iframe
                      src={toEmbedUrl(selectedChemical.videoUrl)!}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-black text-gray-700 text-[11px] uppercase tracking-wide mb-1">Purpose</h4>
                <p className="text-[13px] text-gray-700 leading-relaxed">{selectedChemical.purpose}</p>
              </div>

              <div>
                <h4 className="font-black text-gray-700 text-[11px] uppercase tracking-wide mb-1">Application Guide</h4>
                <p className="text-[13px] text-gray-700 leading-relaxed">{selectedChemical.application}</p>
              </div>

              <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3">
                <h4 className="font-black text-yellow-800 text-[11px] uppercase tracking-wide mb-1">⚠ Safety & Caution</h4>
                <p className="text-[13px] text-yellow-900 leading-relaxed">{selectedChemical.caution}</p>
                {selectedChemical.useModerately && (
                  <p className="mt-2 text-[11px] font-semibold text-orange-700">
                    Reminder: Use <b>moderately</b> and only when needed to avoid harm to the environment, animals, and people.
                  </p>
                )}
              </div>

              <p className="text-[11px] text-gray-400">
                Information is for general guidance only. Always follow the product label and consult your municipal agriculture office.
              </p>

              <button
                onClick={() => setSelectedChemical(null)}
                className="w-full py-3 bg-[#139E1C] text-white font-bold rounded-xl"
                style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.35)' }}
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

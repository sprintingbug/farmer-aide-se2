import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, AlertTriangle, X, MapPin } from 'lucide-react';
import { getAdvisories } from '../../services/mockService';
import { Advisory } from '../../types';
import { format } from 'date-fns';

type Filter = 'all' | 'urgent' | 'general';

export const AdvisoriesPage: React.FC = () => {
  const navigate = useNavigate();
  const advisories = getAdvisories().sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const [selected, setSelected] = useState<Advisory | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const urgentCount  = advisories.filter(a => a.isUrgent).length;
  const generalCount = advisories.filter(a => !a.isUrgent).length;

  const visible = advisories.filter(a =>
    filter === 'all'     ? true :
    filter === 'urgent'  ? a.isUrgent :
    !a.isUrgent
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 shadow-md" style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}>
        <div className="flex items-center gap-3 px-4 pt-4 pb-2">
          <button onClick={() => navigate(-1)} className="bg-white/20 p-2 rounded-xl">
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div>
            <h1 className="font-black text-xl text-white">LGU Advisories</h1>
            <p className="text-green-100 text-xs font-medium">
              {advisories.length} {advisories.length !== 1 ? 'advisories' : 'advisory'} from your municipality
            </p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 px-4 pb-3">
          {([
            { key: 'all',     label: 'All',     count: advisories.length },
            { key: 'urgent',  label: 'Urgent',  count: urgentCount },
            { key: 'general', label: 'General', count: generalCount },
          ] as { key: Filter; label: string; count: number }[]).map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`flex items-center gap-1.5 text-[11px] font-black px-3.5 py-1.5 rounded-full transition-all ${
                filter === key
                  ? 'bg-white text-[#139E1C] shadow-sm'
                  : 'bg-white/20 text-white/80'
              }`}
            >
              {label}
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                filter === key ? 'bg-green-100 text-[#139E1C]' : 'bg-white/20 text-white'
              }`}>
                {count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3 mt-1">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
              <Bell size={36} className="text-[#139E1C]" />
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-700 text-base">No advisories yet</p>
              <p className="text-gray-400 text-sm mt-1">Your LGU hasn't posted any advisories.</p>
            </div>
          </div>
        ) : (
          visible.map((adv) => (
            <button
              key={adv.id}
              onClick={() => setSelected(adv)}
              className={`w-full text-left bg-white rounded-2xl shadow-sm overflow-hidden border-l-4 active:scale-[0.98] transition-transform ${
                adv.isUrgent ? 'border-red-500' : 'border-[#139E1C]'
              }`}
            >
              <div className="p-4 flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  adv.isUrgent ? 'bg-red-100' : 'bg-green-100'
                }`}>
                  {adv.isUrgent
                    ? <AlertTriangle size={20} className="text-red-600" />
                    : <Bell size={20} className="text-[#139E1C]" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-black text-gray-900 text-sm">{adv.title}</h3>
                    {adv.isUrgent && (
                      <span className="text-[9px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">
                        URGENT
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{adv.content}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <p className="text-[10px] text-gray-400 font-semibold">
                      {format(new Date(adv.date), 'MMM d, yyyy • h:mm a')}
                    </p>
                    {adv.targetBarangay && (
                      <span className="text-[10px] text-[#139E1C] font-semibold flex items-center gap-0.5">
                        <MapPin size={9} /> {adv.targetBarangay}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Full Advisory Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="p-5 text-white"
              style={{
                background: selected.isUrgent
                  ? 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)'
                  : 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                    {selected.isUrgent ? <AlertTriangle size={20} /> : <Bell size={20} />}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      {selected.isUrgent ? 'Urgent Advisory' : 'LGU Advisory'}
                    </p>
                    <h3 className="font-black text-lg leading-tight">{selected.title}</h3>
                  </div>
                </div>
                <button onClick={() => setSelected(null)} className="bg-white/20 p-1.5 rounded-full shrink-0">
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs text-gray-400 font-semibold">
                <span>🕐</span>
                <span>{format(new Date(selected.date), "EEEE, MMMM d, yyyy 'at' h:mm a")}</span>
              </div>
              <p className="text-gray-700 text-sm leading-relaxed">{selected.content}</p>
              {selected.targetBarangay && (
                <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-xl">
                  <MapPin size={14} className="text-[#139E1C]" />
                  <span className="text-[#139E1C] font-bold text-xs">Target Area:</span>
                  <span className="text-gray-700 text-xs">{selected.targetBarangay}</span>
                </div>
              )}
              <button
                onClick={() => setSelected(null)}
                className="w-full py-3.5 bg-[#139E1C] text-white font-bold rounded-xl shadow-md mt-1"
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

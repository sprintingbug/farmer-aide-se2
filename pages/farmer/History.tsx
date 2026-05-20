import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getScans, deleteScan } from '../../services/mockService';
import { ScanResult, UserRole } from '../../types';
import { format } from 'date-fns';
import { Clock, CheckCircle2, Camera, X, MapPin, FileText, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';

type FilterStatus = 'all' | 'pending' | 'validated' | 'rejected';

const FILTER_TABS: { label: string; value: FilterStatus }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Validated', value: 'validated' },
  { label: 'Rejected', value: 'rejected' },
];

const statusBg: Record<string, string> = {
  validated: 'bg-[#139E1C] text-white',
  rejected: 'bg-red-500 text-white',
  pending: 'bg-amber-400 text-white',
};

const statusBorder: Record<string, string> = {
  validated: 'border-[#139E1C]',
  rejected: 'border-red-500',
  pending: 'border-amber-400',
};

const statusLabel: Record<string, string> = {
  validated: 'VALIDATED',
  rejected: 'REJECTED',
  pending: 'PENDING',
};

export const History: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [scans, setScans] = useState<ScanResult[]>(() => getScans(UserRole.FARMER, user?.id));
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');
  const [selected, setSelected] = useState<ScanResult | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = activeFilter === 'all'
    ? scans
    : scans.filter(s => s.status === activeFilter);

  const countFor = (f: FilterStatus) =>
    f === 'all' ? scans.length : scans.filter(s => s.status === f).length;

  const handleDelete = (scanId: string) => {
    deleteScan(scanId);
    setScans(prev => prev.filter(s => s.id !== scanId));
    setSelected(null);
    setConfirmDeleteId(null);
    showToast('Scan deleted', 'error');
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 shadow-md" style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}>
        <div className="p-4">
          <h1 className="font-black text-xl text-white">Scan History</h1>
          <p className="text-green-100 text-xs font-medium mt-0.5">
            {scans.length} scan{scans.length !== 1 ? 's' : ''} recorded
          </p>
        </div>

        {/* Filter tabs */}
        <div className="flex px-3 pb-2 gap-2 overflow-x-auto">
          {FILTER_TABS.map(tab => {
            const count = countFor(tab.value);
            const active = activeFilter === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => setActiveFilter(tab.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white text-[#139E1C] shadow-md'
                    : 'bg-white/20 text-white'
                }`}
              >
                {tab.label}
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-green-100 text-[#139E1C]' : 'bg-white/20 text-white'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 space-y-3 mt-1">
        {filtered.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-4">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
              <Camera size={36} className="text-[#139E1C]" />
            </div>
            <div>
              <p className="font-bold text-gray-700 text-base">
                {activeFilter === 'all' ? 'No scans yet' : `No ${activeFilter} scans`}
              </p>
              <p className="text-gray-400 text-sm mt-1">
                {activeFilter === 'all' ? 'Upload a leaf photo to get started' : 'Nothing in this category yet'}
              </p>
            </div>
            {activeFilter === 'all' && (
              <button
                onClick={() => navigate('/farmer/scan')}
                className="mt-2 py-3 px-8 bg-[#139E1C] text-white font-bold rounded-2xl shadow-lg"
                style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.4)' }}
              >
                Scan Your First Leaf
              </button>
            )}
          </div>
        ) : (
          filtered.map((scan) => (
            <div
              key={scan.id}
              className={`relative bg-white rounded-2xl shadow-sm border-l-4 flex overflow-hidden ${statusBorder[scan.status]}`}
            >
              <button
                onClick={() => setSelected(scan)}
                className="flex flex-1 text-left active:scale-95 transition-transform"
              >
                <div className="w-24 h-24 bg-gray-200 shrink-0 overflow-hidden">
                  <img src={scan.imageUrl} alt="Scan" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 py-3 pr-10 pl-3">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-black text-gray-900 text-base leading-tight">
                      {scan.validatedDiagnosis || scan.aiDiagnosis}
                    </h3>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${statusBg[scan.status]}`}>
                      {statusLabel[scan.status]}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1 font-medium">
                    {format(new Date(scan.date), 'MMM d, yyyy • h:mm a')}
                  </p>
                  {scan.status === 'validated' && (
                    <div className="mt-2 flex items-center text-xs text-[#139E1C] font-semibold">
                      <CheckCircle2 size={12} className="mr-1" /> Validated by LGU
                    </div>
                  )}
                  {scan.status === 'pending' && (
                    <div className="mt-2 flex items-center text-xs text-amber-600 font-semibold">
                      <Clock size={12} className="mr-1" /> Awaiting review
                    </div>
                  )}
                  {scan.status === 'rejected' && (
                    <div className="mt-2 flex items-center text-xs text-red-500 font-semibold">
                      <X size={12} className="mr-1" /> Rejected by LGU
                    </div>
                  )}
                </div>
              </button>
              <button
                onClick={() => setConfirmDeleteId(scan.id)}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Scan Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header image + gradient overlay */}
            <div className="relative h-48 bg-gray-200 overflow-hidden">
              <img
                src={selected.imageUrl}
                alt="Scan"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: selected.status === 'validated'
                    ? 'linear-gradient(to top, rgba(10,92,15,0.85) 0%, transparent 60%)'
                    : selected.status === 'rejected'
                    ? 'linear-gradient(to top, rgba(220,38,38,0.85) 0%, transparent 60%)'
                    : 'linear-gradient(to top, rgba(180,120,0,0.75) 0%, transparent 60%)',
                }}
              />
              <div className="absolute bottom-0 left-0 right-0 p-4 flex justify-between items-end">
                <div>
                  <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mb-0.5">Diagnosis</p>
                  <h3 className="font-black text-white text-lg leading-tight">
                    {selected.validatedDiagnosis || selected.aiDiagnosis}
                  </h3>
                </div>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${statusBg[selected.status]}`}>
                  {statusLabel[selected.status]}
                </span>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 bg-black/30 p-1.5 rounded-full"
              >
                <X size={16} className="text-white" />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Timestamp & location */}
              <div className="flex flex-wrap gap-3 text-xs text-gray-400 font-semibold">
                <span>🕐 {format(new Date(selected.date), "MMM d, yyyy 'at' h:mm a")}</span>
                {selected.location && (
                  <span className="flex items-center gap-0.5">
                    <MapPin size={11} /> {selected.location}
                  </span>
                )}
              </div>

              {/* Confidence */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-wide">AI Confidence</p>
                  <span className="text-xs font-black text-gray-800">{Math.round(selected.aiConfidence * 100)}%</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.round(selected.aiConfidence * 100)}%`,
                      background: selected.aiConfidence > 0.7
                        ? 'linear-gradient(90deg, #139E1C, #22c55e)'
                        : selected.aiConfidence > 0.4
                        ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                        : 'linear-gradient(90deg, #ef4444, #f87171)',
                    }}
                  />
                </div>
              </div>

              {/* AI Recommendation */}
              <div className="bg-green-50 border-l-4 border-[#139E1C] rounded-r-xl p-4">
                <p className="text-[10px] font-black text-[#139E1C] uppercase tracking-widest mb-1 flex items-center gap-1">
                  <FileText size={11} /> Recommendation
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">{selected.aiRecommendation}</p>
              </div>

              {/* Admin notes if validated/rejected */}
              {selected.adminNotes && (
                <div className={`border-l-4 rounded-r-xl p-4 ${
                  selected.status === 'validated' ? 'bg-green-50 border-[#139E1C]' : 'bg-red-50 border-red-500'
                }`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
                    selected.status === 'validated' ? 'text-[#139E1C]' : 'text-red-500'
                  }`}>
                    LGU Notes
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">{selected.adminNotes}</p>
                  {selected.validatedAt && (
                    <p className="text-[10px] text-gray-400 mt-1">
                      {format(new Date(selected.validatedAt), "MMM d, yyyy 'at' h:mm a")}
                      {selected.validatedBy && ` · ${selected.validatedBy}`}
                    </p>
                  )}
                </div>
              )}

              {/* Farmer notes */}
              {selected.farmerNotes && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Your Notes</p>
                  <p className="text-sm text-gray-600">{selected.farmerNotes}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setSelected(null)}
                  className="flex-1 py-3.5 bg-[#139E1C] text-white font-bold rounded-xl shadow-md"
                  style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.35)' }}
                >
                  Close
                </button>
                <button
                  onClick={() => setConfirmDeleteId(selected.id)}
                  className="py-3.5 px-4 bg-red-50 border-2 border-red-200 text-red-600 font-bold rounded-xl flex items-center gap-2"
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-6"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-fade-in-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={22} className="text-red-500" />
            </div>
            <h3 className="font-black text-gray-900 text-center text-lg">Delete this scan?</h3>
            <p className="text-sm text-gray-400 text-center mt-1 mb-6">This cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-3 border-2 border-gray-200 text-gray-700 font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl shadow-md"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

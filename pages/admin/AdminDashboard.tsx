import React, { useState } from 'react';
import { getStats, getScans, validateScan, rejectScan, getFarmers, getAdvisories, createAdvisory, deleteAdvisory } from '../../services/mockService';
import { UserRole, ScanResult, Advisory, User } from '../../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Check, X, Search, Filter, Download, Users, Bell, LayoutDashboard, Plus, Trash2, LogOut, FileText, History } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const AdminDashboard: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const stats = getStats();
  const [activeTab, setActiveTab] = useState<'overview' | 'validations' | 'history' | 'farmers' | 'advisories'>('overview');
  const [scans, setScans] = useState<ScanResult[]>(getScans(UserRole.ADMIN));
  const [farmers] = useState<User[]>(getFarmers());
  const [advisories, setAdvisories] = useState<Advisory[]>(getAdvisories());
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [validationNote, setValidationNote] = useState('');

  // Search States
  const [farmerSearch, setFarmerSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // New Advisory State
  const [isAddingAdvisory, setIsAddingAdvisory] = useState(false);
  const [newAdvisory, setNewAdvisory] = useState({ title: '', content: '', isUrgent: false });

  // Transform data for chart
  const chartData = Object.entries(stats.byDisease).map(([name, count]) => ({ name, count }));

  const pendingScans = scans.filter(s => s.status === 'pending');
  const validatedScans = scans.filter(s => s.status === 'validated');

  // Filtered Lists
  const filteredFarmers = farmers.filter(f => 
    f.name.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    f.municipality?.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    f.barangay?.toLowerCase().includes(farmerSearch.toLowerCase())
  );

  const filteredHistory = validatedScans.filter(s => {
    const farmer = farmers.find(f => f.id === s.userId);
    const searchLower = historySearch.toLowerCase();
    return (
      (s.validatedDiagnosis?.toLowerCase().includes(searchLower)) ||
      (farmer?.name.toLowerCase().includes(searchLower))
    );
  });

  const handleValidate = (scanId: string) => {
    validateScan(scanId, selectedScan?.aiDiagnosis || 'Confirmed', validationNote);
    setScans(getScans(UserRole.ADMIN));
    setSelectedScan(null);
    setValidationNote('');
  };

  const handleReject = (scanId: string) => {
    rejectScan(scanId, validationNote);
    setScans(getScans(UserRole.ADMIN));
    setSelectedScan(null);
    setValidationNote('');
  };

  const handleDeleteAdvisory = (id: string) => {
    deleteAdvisory(id);
    setAdvisories(getAdvisories());
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleAddAdvisory = (e: React.FormEvent) => {
    e.preventDefault();
    const advisory: Advisory = {
      id: Date.now().toString(),
      title: newAdvisory.title,
      content: newAdvisory.content,
      date: new Date().toISOString(),
      isUrgent: newAdvisory.isUrgent
    };
    createAdvisory(advisory);
    setAdvisories(getAdvisories());
    setIsAddingAdvisory(false);
    setNewAdvisory({ title: '', content: '', isUrgent: false });
  };

  // --- CSV EXPORT FUNCTIONS ---
  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportScans = () => {
    const headers = ['Scan ID', 'Farmer Name', 'Location', 'Date', 'Crop Variety', 'Initial Diagnosis', 'Deep Learning Confidence', 'Status', 'LGU Diagnosis', 'LGU Notes'];
    const rows = scans.map(s => {
      const farmer = farmers.find(f => f.id === s.userId);
      const farmerName = farmer ? farmer.name : 'Unknown';
      const location = farmer ? `${farmer.barangay}, ${farmer.municipality}` : 'Unknown';
      return [
        s.id,
        `"${farmerName}"`,
        `"${location}"`,
        s.date,
        s.cropVariety || '',
        s.aiDiagnosis,
        s.aiConfidence,
        s.status,
        s.validatedDiagnosis || '',
        `"${s.adminNotes || ''}"`
      ].join(',');
    });
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    downloadCSV(csvContent, `farmer_scans_${format(new Date(), 'yyyyMMdd')}.csv`);
  };

  const handleExportFarmers = () => {
    const headers = ['ID', 'Full Name', 'Mobile Number', 'Municipality', 'Barangay'];
    const rows = farmers.map(f => [
      f.id,
      `"${f.name}"`,
      f.mobileNumber,
      f.municipality,
      f.barangay
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    downloadCSV(csvContent, `farmer_registry_${format(new Date(), 'yyyyMMdd')}.csv`);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* Top Navigation / Header */}
      <div className="sticky top-0 z-40 shadow-lg" style={{background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)'}}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-xl text-white mr-3">
                <LayoutDashboard size={20} />
              </div>
              <div>
                <h1 className="text-lg font-black text-white leading-none">Admin Dashboard</h1>
                <p className="text-xs text-green-100 mt-0.5 font-medium">Farmer Aide LGU Portal</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-white/70 hover:text-white hover:bg-white/20 transition-colors p-2 rounded-xl"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>

        {/* Tabs — green-tinted sub-bar */}
        <div className="bg-white/10 border-t border-white/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-1 overflow-x-auto no-scrollbar">
              {[
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'validations', label: `Validate (${pendingScans.length})`, icon: Check },
                { id: 'history', label: 'History', icon: History },
                { id: 'farmers', label: 'Farmers', icon: Users },
                { id: 'advisories', label: 'Advisories', icon: Bell },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center whitespace-nowrap px-4 py-3 border-b-4 font-semibold text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-white text-white'
                        : 'border-transparent text-white/60 hover:text-white/90'
                    }`}
                  >
                    <Icon size={15} className="mr-1.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* --- OVERVIEW TAB --- */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">System Overview</h2>
              <div className="flex space-x-2">
                 <Button size="sm" variant="outline" onClick={handleExportScans}>
                    <Download size={16} className="mr-2" /> Export Scans
                 </Button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div
                onClick={() => setActiveTab('history')}
                className="p-6 rounded-2xl cursor-pointer hover:opacity-90 transition-opacity shadow-lg text-white"
                style={{background: 'linear-gradient(135deg, #139E1C 0%, #0a5c0f 100%)'}}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-xl"><FileText size={24} /></div>
                  <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Total Scans</span>
                </div>
                <h2 className="text-4xl font-black">{stats.totalScans}</h2>
                <p className="text-sm text-white/80 mt-1">Across all barangays</p>
              </div>

              <div
                onClick={() => setActiveTab('validations')}
                className="p-6 rounded-2xl cursor-pointer hover:opacity-90 transition-opacity shadow-lg text-white"
                style={{background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)'}}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-xl"><Check size={24} /></div>
                  <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Pending Review</span>
                </div>
                <h2 className="text-4xl font-black">{stats.pending}</h2>
                <p className="text-sm text-white/80 mt-1">Requires validation</p>
              </div>

              <div
                onClick={() => setActiveTab('farmers')}
                className="p-6 rounded-2xl cursor-pointer hover:opacity-90 transition-opacity shadow-lg text-white"
                style={{background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)'}}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-xl"><Users size={24} /></div>
                  <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Farmers</span>
                </div>
                <h2 className="text-4xl font-black">{farmers.length}</h2>
                <p className="text-sm text-white/80 mt-1">Registered users</p>
              </div>
            </div>

            {/* Chart */}
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
              <h3 className="font-black text-gray-900 mb-1 text-base border-l-4 border-[#139E1C] pl-3">Disease Reports by Type</h3>
              <p className="text-xs text-gray-400 mb-6 pl-3">Total submissions per disease category</p>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{top: 16, right: 8, left: -10, bottom: 0}}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fontWeight: 600, fill: '#6b7280'}} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                    <Tooltip cursor={{fill: '#f0fdf4'}} contentStyle={{borderRadius: '12px', border: '1px solid #bbf7d0', fontWeight: 600}} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={48}>
                      {chartData.map((_, index) => (
                        <rect key={index} fill="url(#greenGrad)" />
                      ))}
                    </Bar>
                    <defs>
                      <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1ec92a" />
                        <stop offset="100%" stopColor="#139E1C" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* --- VALIDATIONS TAB --- */}
        {activeTab === 'validations' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
            {/* List */}
            <div className="lg:col-span-1 bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 flex flex-col h-[calc(100vh-12rem)]">
              <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                 <h3 className="font-bold text-gray-700">Pending Queue</h3>
                 <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full">{pendingScans.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
                {pendingScans.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 text-sm flex flex-col items-center">
                    <Check size={40} className="mb-2 opacity-20" />
                    <p>All caught up!</p>
                    <p>No pending scans.</p>
                  </div>
                ) : (
                  pendingScans.map(scan => (
                    <div 
                      key={scan.id} 
                      onClick={() => setSelectedScan(scan)}
                      className={`p-4 cursor-pointer hover:bg-green-50 transition-colors border-l-4 ${selectedScan?.id === scan.id ? 'bg-green-50 border-[#139E1C]' : 'border-transparent'}`}
                    >
                      <div className="flex justify-between mb-1">
                        <span className="font-semibold text-sm text-gray-900">{scan.aiDiagnosis}</span>
                        <span className="text-[10px] text-gray-500">{format(new Date(scan.date), 'MMM d')}</span>
                      </div>
                      <p className="text-xs text-gray-500 truncate mb-2">{scan.farmerNotes || 'No notes'}</p>
                      <div className="flex items-center justify-between">
                         <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                           Conf: {(scan.aiConfidence * 100).toFixed(0)}%
                         </span>
                         <span className="text-[10px] text-gray-400">ID: {scan.id.substring(0,6)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Detail / Action */}
            <div className="lg:col-span-2">
              {selectedScan ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 h-full overflow-y-auto">
                  <div className="flex justify-between items-start mb-6">
                     <div>
                       <h2 className="text-xl font-bold">Validate Diagnosis</h2>
                       <p className="text-sm text-gray-500">Scan ID: {selectedScan.id}</p>
                     </div>
                     <button onClick={() => setSelectedScan(null)} className="text-gray-400 hover:text-gray-600 md:hidden">
                       <X size={24} />
                     </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                     <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={selectedScan.imageUrl} alt="Leaf" className="w-full h-full object-cover" />
                     </div>
                     <div className="space-y-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                          <p className="text-xs text-blue-600 uppercase font-bold tracking-wider mb-1">Initial Diagnosis</p>
                          <p className="font-bold text-lg text-gray-900">{selectedScan.aiDiagnosis}</p>
                          <p className="text-sm text-gray-600 mt-1">Confidence Score: <span className="font-semibold">{(selectedScan.aiConfidence * 100).toFixed(1)}%</span></p>
                        </div>
                        
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                           <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-2">Metadata</p>
                           <div className="grid grid-cols-2 gap-4">
                             <div>
                               <p className="text-xs text-gray-400">Farmer Notes</p>
                               <p className="text-sm font-medium">{selectedScan.farmerNotes || "None"}</p>
                             </div>
                             <div>
                               <p className="text-xs text-gray-400">Crop Variety</p>
                               <p className="text-sm font-medium">{selectedScan.cropVariety || "Unknown"}</p>
                             </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  <div className="border-t border-gray-100 pt-6">
                    <h3 className="font-bold text-gray-800 mb-4">LGU Action</h3>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Validation Note / Recommendation</label>
                      <textarea 
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-[#139E1C] focus:border-[#139E1C]"
                        rows={3}
                        placeholder="e.g. Confirmed Brown Spot. Recommend drainage."
                        value={validationNote}
                        onChange={(e) => setValidationNote(e.target.value)}
                      ></textarea>
                    </div>
                    <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                      <Button onClick={() => handleValidate(selectedScan.id)} className="flex-1">
                        <Check size={18} className="mr-2" /> Confirm & Validate
                      </Button>
                      <Button variant="outline" className="flex-1 !border-red-400 !text-red-500 hover:!bg-red-50" onClick={() => handleReject(selectedScan.id)}>
                        <X size={18} className="mr-2" /> Reject
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={() => setSelectedScan(null)}>
                         Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-gray-400 p-10 min-h-[300px]">
                   <Search size={48} className="mb-4 opacity-50" />
                   <p className="font-medium">Select a scan from the list to view details</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- HISTORY TAB --- */}
        {activeTab === 'history' && (
          <div className="animate-fade-in-up space-y-6">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Validation History</h2>
             </div>

             {/* Search Filter for History */}
             <div className="relative">
                <Search size={18} className="absolute left-3 top-3 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search by diagnosis or farmer name..."
                  className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-[#139E1C] focus:border-[#139E1C]"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
             </div>
             
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead style={{background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)'}}>
                      <tr>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Farmer</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Diagnosis</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Validator</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {filteredHistory.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-gray-500">No validated scans match your search.</td>
                        </tr>
                      ) : (
                        filteredHistory.map((scan, i) => {
                          const farmer = farmers.find(f => f.id === scan.userId);
                          return (
                            <tr key={scan.id} className={`hover:bg-green-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">
                                {format(new Date(scan.date), 'MMM d, yyyy')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-bold text-gray-900">{farmer?.name || 'Unknown'}</div>
                                <div className="text-xs text-gray-400">{farmer?.municipality}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="text-sm font-black text-[#139E1C]">{scan.validatedDiagnosis}</span>
                                <div className="text-xs text-gray-400">{scan.aiDiagnosis}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {scan.validatedBy || 'Admin'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
             </div>
          </div>
        )}

        {/* --- FARMERS TAB --- */}
        {activeTab === 'farmers' && (
          <div className="animate-fade-in-up space-y-6">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Registered Farmers</h2>
                <Button size="sm" variant="outline" onClick={handleExportFarmers}>
                  <Download size={16} className="mr-2" /> Export Registry
                </Button>
             </div>

             {/* Search Filter for Farmers */}
             <div className="relative">
                <Search size={18} className="absolute left-3 top-3 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search by name, barangay or municipality..."
                  className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-[#139E1C] focus:border-[#139E1C]"
                  value={farmerSearch}
                  onChange={(e) => setFarmerSearch(e.target.value)}
                />
             </div>
             
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead style={{background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)'}}>
                      <tr>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Mobile</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Location</th>
                        <th className="px-6 py-3.5 text-left text-xs font-bold text-white uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {filteredFarmers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-gray-500">No farmers match your search.</td>
                        </tr>
                      ) : (
                        filteredFarmers.map((farmer, i) => (
                          <tr key={farmer.id} className={`hover:bg-green-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md" style={{background: 'linear-gradient(135deg, #139E1C, #0a5c0f)'}}>
                                  {farmer.name.charAt(0)}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-bold text-gray-900">{farmer.name}</div>
                                  <div className="text-xs text-gray-400">ID: {farmer.id.substring(0,8)}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600">
                              {farmer.mobileNumber}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {farmer.barangay}, {farmer.municipality}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-3 py-1 text-xs font-bold rounded-full bg-[#139E1C] text-white">
                                Active
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
             </div>
          </div>
        )}

        {/* --- ADVISORIES TAB --- */}
        {activeTab === 'advisories' && (
          <div className="animate-fade-in-up space-y-6">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Public Advisories</h2>
                <Button size="sm" onClick={() => setIsAddingAdvisory(true)}>
                  <Plus size={16} className="mr-2" /> New Advisory
                </Button>
             </div>

             {isAddingAdvisory && (
                <div className="bg-white p-6 rounded-xl shadow-lg border border-[#139E1C] mb-6">
                   <h3 className="font-bold text-gray-900 mb-4">Draft New Advisory</h3>
                   <form onSubmit={handleAddAdvisory} className="space-y-4">
                      <div>
                         <label className="block text-sm font-medium text-gray-700">Title</label>
                         <input 
                           type="text" 
                           required
                           className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-[#139E1C] focus:border-[#139E1C]"
                           placeholder="e.g. Typhoon Warning"
                           value={newAdvisory.title}
                           onChange={e => setNewAdvisory({...newAdvisory, title: e.target.value})}
                         />
                      </div>
                      <div>
                         <label className="block text-sm font-medium text-gray-700">Content</label>
                         <textarea 
                           required
                           rows={3}
                           className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-[#139E1C] focus:border-[#139E1C]"
                           placeholder="Details for the farmers..."
                           value={newAdvisory.content}
                           onChange={e => setNewAdvisory({...newAdvisory, content: e.target.value})}
                         ></textarea>
                      </div>
                      <div className="flex items-center">
                         <input 
                           id="urgent"
                           type="checkbox"
                           className="h-4 w-4 text-[#139E1C] focus:ring-[#139E1C] border-gray-300 rounded"
                           checked={newAdvisory.isUrgent}
                           onChange={e => setNewAdvisory({...newAdvisory, isUrgent: e.target.checked})}
                         />
                         <label htmlFor="urgent" className="ml-2 block text-sm text-gray-900 font-medium">
                           Mark as Urgent / Emergency
                         </label>
                      </div>
                      <div className="flex justify-end space-x-3 pt-2">
                         <Button type="button" variant="outline" onClick={() => setIsAddingAdvisory(false)}>Cancel</Button>
                         <Button type="submit">Post Advisory</Button>
                      </div>
                   </form>
                </div>
             )}
             
             <div className="grid gap-4">
                {advisories.map(adv => (
                   <div key={adv.id} className={`bg-white rounded-2xl shadow-md overflow-hidden border-t-4 ${adv.isUrgent ? 'border-red-500' : 'border-[#139E1C]'}`}>
                      <div className="p-5 flex justify-between items-start">
                         <div className="flex items-start space-x-3">
                            <div className={`p-2.5 rounded-xl shrink-0 ${adv.isUrgent ? 'bg-red-100 text-red-600' : 'bg-green-100 text-[#139E1C]'}`}>
                               <Bell size={20} />
                            </div>
                            <div>
                               <div className="flex items-center gap-2 mb-1">
                                 <h3 className={`font-black text-base ${adv.isUrgent ? 'text-red-700' : 'text-gray-900'}`}>{adv.title}</h3>
                                 {adv.isUrgent && <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">URGENT</span>}
                               </div>
                               <p className="text-xs text-gray-400 mb-2 font-medium">{format(new Date(adv.date), 'MMMM d, yyyy • h:mm a')}</p>
                               <p className="text-sm text-gray-700 leading-relaxed">{adv.content}</p>
                            </div>
                         </div>
                         <button
                           onClick={() => handleDeleteAdvisory(adv.id)}
                           className="text-gray-300 hover:text-red-500 transition-colors shrink-0 ml-2"
                         >
                            <Trash2 size={18} />
                         </button>
                      </div>
                   </div>
                ))}
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { Camera, ArrowLeft, MapPin, Loader2, CheckCircle, ServerOff, Wifi, AlertTriangle, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { createScan } from '../../services/mockService';
import { analyzeLeafImage } from '../../services/mlIntegration';
import { ScanResult } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

export const ScanLeaf: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'capture' | 'details' | 'analyzing' | 'result'>('capture');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  const [metadata, setMetadata] = useState({
    cropVariety: '',
    notes: '',
  });
  
  // Extend result type to include the isMock and backendSource flags
  const [result, setResult] = useState<(Partial<ScanResult> & { isMock?: boolean; backendSource?: 'tensorflow' | 'simulation' }) | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file); // Store the raw file for API upload
      
      // Create preview for UI
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImagePreview(ev.target?.result as string);
        setStep('details');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!imageFile) return;
    
    setStep('analyzing');
    try {
      // Use the integration layer (Real API or Mock)
      const mlResult = await analyzeLeafImage(imageFile, metadata, language);
      setResult(mlResult);

      // Save to local mock DB for history view
      const newScan: ScanResult = {
        id: Math.random().toString(36).substr(2, 9),
        userId: user!.id,
        imageUrl: imagePreview!, // Store the base64 preview for local display
        date: new Date().toISOString(),
        cropVariety: metadata.cropVariety,
        farmerNotes: metadata.notes,
        status: 'pending',
        aiDiagnosis: mlResult.aiDiagnosis || 'Unknown',
        aiConfidence: mlResult.aiConfidence || 0,
        aiRecommendation: mlResult.aiRecommendation || 'No recommendation',
      };
      createScan(newScan);
      
      setStep('result');
    } catch (e) {
      console.error(e);
      alert("Error analyzing image");
      setStep('details');
    }
  };

  // Helper to determine badge status
  const getStatusBadge = () => {
    if (!result) return null;

    if (result.isMock) {
      return (
        <div className="flex items-center justify-center p-2 rounded-lg text-xs font-bold uppercase tracking-wider bg-yellow-100 text-yellow-800 border border-yellow-200">
           <ServerOff size={14} className="mr-2" /> Browser Simulation (Offline)
        </div>
      );
    }

    if (result.backendSource === 'tensorflow') {
      return (
        <div className="flex items-center justify-center p-2 rounded-lg text-xs font-bold uppercase tracking-wider bg-green-100 text-green-800 border border-green-200">
           <Wifi size={14} className="mr-2" /> Live AI Model (TensorFlow)
        </div>
      );
    }

    return (
      <div className="flex items-center justify-center p-2 rounded-lg text-xs font-bold uppercase tracking-wider bg-orange-100 text-orange-800 border border-orange-200">
         <AlertTriangle size={14} className="mr-2" /> EfficientNetB0 Logic
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="p-4 flex items-center sticky top-0 z-30 text-white shadow-lg" style={{background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)'}}>
        <button onClick={() => navigate(-1)} className="p-2 mr-2 bg-white/20 rounded-xl">
          <ArrowLeft size={22} className="text-white" />
        </button>
        <h1 className="font-black text-lg">Scan Leaf</h1>
      </div>

      <div className="p-5 max-w-lg mx-auto">
        {step === 'capture' && (
          <div className="flex flex-col items-center justify-center space-y-6 mt-10">
            <div className="w-64 h-64 border-4 border-[#139E1C] rounded-3xl flex flex-col items-center justify-center bg-green-50 shadow-lg" style={{boxShadow: '0 0 0 8px rgba(19,158,28,0.12)'}}>
              <div className="w-20 h-20 bg-[#139E1C] rounded-2xl flex items-center justify-center mb-3 shadow-md">
                <Camera size={40} className="text-white" />
              </div>
              <p className="text-[#139E1C] font-bold text-sm">Tap to Upload</p>
              <p className="text-gray-400 text-xs mt-1">JPG, PNG supported</p>
            </div>
            <p className="text-center text-gray-500 text-sm max-w-xs">
              Take a <span className="font-semibold text-gray-700">clear, well-lit photo</span> of the affected rice leaf. Avoid shadows and blurry images.
            </p>

            <div className="w-full space-y-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 bg-[#139E1C] hover:bg-[#0F8216] text-white font-bold text-base rounded-2xl shadow-lg flex items-center justify-center transition-all active:scale-95"
                style={{boxShadow: '0 4px 20px rgba(19,158,28,0.4)'}}
              >
                <Camera className="mr-2" size={22} /> Take Photo / Upload
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileSelect}
              />
            </div>
          </div>
        )}

        {step === 'details' && imagePreview && (
          <div className="space-y-6">
            <div className="relative h-48 w-full rounded-xl overflow-hidden shadow-md">
              <img src={imagePreview} alt="Selected" className="w-full h-full object-cover" />
              <button 
                onClick={() => setStep('capture')}
                className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full"
              >
                <ArrowLeft size={16} />
              </button>
            </div>

            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 space-y-4">
              <h3 className="font-bold text-gray-800">Additional Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Crop Variety</label>
                <input
                  type="text"
                  placeholder="e.g., NSIC Rc 222"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-[#139E1C] focus:border-[#139E1C]"
                  value={metadata.cropVariety}
                  onChange={e => setMetadata({...metadata, cropVariety: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  placeholder="Describe what you see..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-[#139E1C] focus:border-[#139E1C]"
                  rows={3}
                  value={metadata.notes}
                  onChange={e => setMetadata({...metadata, notes: e.target.value})}
                />
              </div>

              <div className="flex items-center text-xs text-gray-500">
                <MapPin size={14} className="mr-1" />
                Location will be tagged automatically
              </div>
            </div>

            <Button fullWidth onClick={handleSubmit}>
              Analyze Leaf
            </Button>
          </div>
        )}

        {step === 'analyzing' && (
          <div className="flex flex-col items-center justify-center mt-20 space-y-6">
            <div className="relative flex items-center justify-center w-28 h-28">
              <div className="absolute w-28 h-28 bg-[#139E1C]/20 rounded-full animate-pulse-ring"></div>
              <div className="absolute w-20 h-20 bg-[#139E1C]/15 rounded-full animate-pulse-ring" style={{animationDelay: '0.4s'}}></div>
              <div className="w-16 h-16 bg-[#139E1C] rounded-full flex items-center justify-center shadow-lg">
                <Loader2 size={32} className="text-white animate-spin" />
              </div>
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-800 text-lg">Analyzing leaf...</p>
              <p className="text-sm text-gray-400 mt-1">EfficientNet-B0 is running</p>
            </div>
          </div>
        )}

        {step === 'result' && result && (
          <div className="space-y-4 animate-fade-in-up">
            {/* Status Badge */}
            {getStatusBadge()}

            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              {/* Color-coded top bar by disease */}
              <div className={`p-5 ${
                result.aiDiagnosis === 'Healthy' ? 'bg-gradient-to-r from-green-500 to-green-600' :
                result.aiDiagnosis === 'Leaf Blast' ? 'bg-gradient-to-r from-orange-500 to-amber-500' :
                result.aiDiagnosis === 'Bacterial Leaf Blight' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                'bg-gradient-to-r from-purple-500 to-purple-600'
              } text-white`}>
                <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1">AI Diagnosis</p>
                <h2 className="text-2xl font-black">{result.aiDiagnosis}</h2>
                <div className="flex items-center mt-2 gap-2">
                  <span className="text-xs bg-white/20 font-semibold px-2 py-0.5 rounded-full">
                    {result.aiDiagnosis === 'Healthy' ? 'No Disease' :
                     (result.aiConfidence! > 0.85 ? 'High Severity' : 'Moderate Severity')}
                  </span>
                  <CheckCircle size={16} className="opacity-80" />
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* Confidence bar */}
                <div>
                  <div className="flex justify-between text-sm font-semibold mb-2">
                    <span className="text-gray-700">Confidence Level</span>
                    <span className="text-[#139E1C] font-black">{(result.aiConfidence! * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                    <div
                      className="h-4 rounded-full flex items-center justify-end pr-2 transition-all duration-500"
                      style={{
                        width: `${result.aiConfidence! * 100}%`,
                        background: 'linear-gradient(90deg, #0a5c0f, #139E1C)'
                      }}
                    >
                      <span className="text-white text-[9px] font-black">{(result.aiConfidence! * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </div>

                {/* Recommendation */}
                <div className="bg-green-50 p-4 rounded-xl border-l-4 border-[#139E1C]">
                  <h3 className="font-bold text-[#139E1C] text-sm mb-2">Recommendation</h3>
                  <p className="text-sm text-gray-700 leading-relaxed">{result.aiRecommendation}</p>
                </div>

                <p className="text-xs text-gray-400 text-center">Pending LGU Admin validation</p>
              </div>
            </div>

            <button
              onClick={() => { showToast('Scan saved to history'); navigate('/farmer/history'); }}
              className="w-full py-4 bg-[#139E1C] text-white font-bold rounded-2xl shadow-lg active:scale-95 transition-all"
              style={{boxShadow: '0 4px 20px rgba(19,158,28,0.4)'}}
            >
              Save & View History
            </button>
            {result.aiDiagnosis && result.aiDiagnosis !== 'Healthy' && (
              <button
                onClick={() => navigate('/farmer/knowledge', { state: { search: result.aiDiagnosis } })}
                className="w-full py-3.5 bg-blue-50 border-2 border-blue-200 text-blue-700 font-bold rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <BookOpen size={18} /> Learn More in Knowledge Base
              </button>
            )}
            <button
              onClick={() => setStep('capture')}
              className="w-full py-3.5 border-2 border-[#139E1C] text-[#139E1C] font-bold rounded-2xl hover:bg-green-50 transition-colors"
            >
              Scan Another Leaf
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

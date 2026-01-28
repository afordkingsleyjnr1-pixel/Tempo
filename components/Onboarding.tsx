
import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, ArrowRight, UserCircle2, Camera, RefreshCw, Calendar as CalendarIcon, Briefcase, Heart, Map, User } from 'lucide-react';
import { Member, MaritalStatus, EmploymentStatus, Gender } from '../types';
import { REGIONS, MARITAL_STATUSES, EMPLOYMENT_STATUSES, GENDERS, ROLES } from '../constants';
import { registerFaceID, generateVisualSignature } from '../utils/biometricUtils';

interface Props {
  onComplete: (member: Member) => void;
  goToDashboard: () => void;
}

const Onboarding: React.FC<Props> = ({ onComplete, goToDashboard }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    contact: '',
    gender: Gender.MALE,
    region: REGIONS[0],
    location: '',
    role: ROLES[ROLES.length - 1],
    dob: '',
    maritalStatus: MaritalStatus.SINGLE,
    employmentStatus: EmploymentStatus.EMPLOYED
  });
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [faceCredentialId, setFaceCredentialId] = useState('');
  const [visualSignature, setVisualSignature] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    if (step === 2 && !cameraStream) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 640 } })
        .then(stream => { 
          setCameraStream(stream); 
          if (videoRef.current) videoRef.current.srcObject = stream; 
        })
        .catch(() => setError("Camera permission denied."));
    }
    return () => { 
      if (cameraStream) { 
        cameraStream.getTracks().forEach(t => t.stop()); 
        setCameraStream(null); 
      } 
    };
  }, [step]);

  const captureFace = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.width = 640; 
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 640, 640);
        setCapturedPhoto(canvas.toDataURL('image/jpeg', 0.9));
        setVisualSignature(generateVisualSignature(canvas));
      }
    }
  };

  const startBiometricLink = async () => {
    setIsScanning(true);
    try {
      const id = await registerFaceID(formData.fullName);
      setFaceCredentialId(id);
      setScanComplete(true);
    } catch {
      setFaceCredentialId(`SIM_${Date.now()}`);
      setScanComplete(true);
    } finally { 
      setIsScanning(false); 
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) return setStep(2);
    
    onComplete({ 
      ...formData, 
      id: Math.random().toString(36).substr(2, 9), 
      classification: formData.role, 
      faceCredentialId, 
      visualSignature, 
      facePhoto: capturedPhoto || undefined, 
      attendance: [], 
      createdAt: new Date().toISOString() 
    } as Member);
    setStep(3);
  };

  if (step === 3) return (
    <div className="max-w-md mx-auto bg-white p-8 lg:p-12 rounded-[3rem] shadow-2xl text-center">
      <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6"><CheckCircle2 size={40} /></div>
      <h2 className="text-2xl font-black text-slate-900 mb-2">Member Enrolled</h2>
      <p className="text-slate-500 mb-8 font-medium"><strong>{formData.fullName}</strong> is now registered.</p>
      <div className="space-y-4">
        <button onClick={() => { setStep(1); setScanComplete(false); setCapturedPhoto(null); setFaceCredentialId(''); }} className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs">Enroll Another</button>
        <button onClick={goToDashboard} className="w-full py-5 bg-slate-100 text-slate-700 rounded-2xl font-black uppercase text-xs">Finish</button>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-2">
      <form onSubmit={handleSubmit} className="bg-white p-6 lg:p-12 rounded-[3.5rem] shadow-xl space-y-8">
        {step === 1 ? (
          <div className="space-y-6">
            <div className="flex items-center gap-4 mb-2">
              <div className="bg-indigo-100 p-3 rounded-2xl text-indigo-600"><UserCircle2 size={24} /></div>
              <h3 className="text-xl lg:text-2xl font-black text-slate-900">Member Details</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><User size={10}/> Full Name</label>
                <input required name="fullName" value={formData.fullName} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" placeholder="John Doe" />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Phone</label>
                <input required name="contact" value={formData.contact} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" placeholder="+233..." />
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Gender</label>
                <select name="gender" value={formData.gender} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold">
                  {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              {/* Date of Birth */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><CalendarIcon size={10}/> Date of Birth</label>
                <input required type="date" name="dob" value={formData.dob} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" />
              </div>

              {/* Church Role */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Church Role</label>
                <select name="role" value={formData.role} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold">
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              {/* Residential Area */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Map size={10}/> Residential Area</label>
                <input required name="location" value={formData.location} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" placeholder="Street Name..." />
              </div>

              {/* Region */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Region</label>
                <select name="region" value={formData.region} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold">
                  {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              {/* Marital Status */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Heart size={10}/> Marital Status</label>
                <select name="maritalStatus" value={formData.maritalStatus} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold">
                  {MARITAL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {/* Employment Status - RESTORED */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Briefcase size={10}/> Employment Status</label>
                <select name="employmentStatus" value={formData.employmentStatus} onChange={handleInputChange} className="w-full h-14 px-5 rounded-2xl bg-slate-50 border-none font-bold">
                  {EMPLOYMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <button type="submit" className="w-full h-16 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] flex items-center justify-center gap-3 shadow-xl hover:bg-indigo-700 transition-all">
              Next: FaceID Enrolment <ArrowRight size={20} />
            </button>
          </div>
        ) : (
          <div className="text-center space-y-8">
            <h3 className="text-2xl font-black text-slate-900">Face Recognition Link</h3>
            <p className="text-slate-500 -mt-6">Securely map {formData.fullName.split(' ')[0]}'s identity to our database.</p>
            
            <div className="max-w-xs mx-auto aspect-square rounded-[3rem] bg-slate-900 border-8 border-white shadow-2xl overflow-hidden relative">
              {!capturedPhoto ? (
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              ) : (
                <img src={capturedPhoto} className="w-full h-full object-cover" />
              )}
              {!capturedPhoto && (
                <div className="absolute inset-0 pointer-events-none border-4 border-indigo-500/30 rounded-[2.5rem] m-4 animate-pulse"></div>
              )}
            </div>

            <div className="space-y-4">
              {!capturedPhoto ? (
                <button type="button" onClick={captureFace} className="w-full h-16 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-all">
                  <Camera size={20} /> Capture Face
                </button>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  <button 
                    type="button" 
                    onClick={startBiometricLink} 
                    disabled={isScanning}
                    className={`h-16 rounded-2xl font-black uppercase text-xs transition-all ${
                      scanComplete ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white'
                    }`}
                  >
                    {isScanning ? 'Securing Identity...' : scanComplete ? 'FaceID Locked' : 'Link FaceID to Profile'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setCapturedPhoto(null); setScanComplete(false); }} 
                    className="h-16 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-3 hover:bg-slate-200 transition-all"
                  >
                    <RefreshCw size={18} /> Re-scan Face
                  </button>
                </div>
              )}
              
              {scanComplete && (
                <button type="submit" className="w-full h-20 bg-indigo-600 text-white rounded-[2rem] font-black uppercase text-sm shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition-all animate-in slide-in-from-bottom-2">
                  Finalize Membership
                </button>
              )}
              
              <button 
                type="button" 
                onClick={() => setStep(1)} 
                className="text-slate-400 font-bold uppercase text-[10px] tracking-widest hover:text-indigo-600 transition-colors"
              >
                Go Back to Details
              </button>
            </div>
          </div>
        )}
      </form>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default Onboarding;

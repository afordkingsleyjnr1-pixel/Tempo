
import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  UserCheck, 
  ShieldCheck, 
  Scan, 
  User, 
  Camera, 
  CameraOff, 
  Target, 
  Activity, 
  X, 
  UserPlus, 
  AlertCircle, 
  Database, 
  Check, 
  RefreshCw, 
  CheckCircle2,
  LogIn
} from 'lucide-react';
import { Member } from '../types';
import { verifyFaceID, calculateSimilarity, generateVisualSignature } from '../utils/biometricUtils';

interface Props {
  members: Member[];
  onScan: (faceCredentialId: string) => void;
  onNavigateToEnroll: () => void;
}

const AttendanceScanner: React.FC<Props> = ({ members, onScan, onNavigateToEnroll }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [matchProgress, setMatchProgress] = useState(0);
  const [similarity, setSimilarity] = useState<number | null>(null);
  const [lastScanned, setLastScanned] = useState<Member | null>(null);
  const [isSignedId, setIsSignedIn] = useState(false);
  const [errorStatus, setErrorStatus] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState('Face Recognition Standby');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const matchIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    initCamera();
    return () => {
      if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
    };
  }, []);

  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setCameraStream(stream);
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraError(null);
    } catch (err) {
      setCameraError("Camera permission required for facial recognition.");
    }
  };

  const triggerVisualMatch = async (preSelectedMember?: Member) => {
    if (isScanning || !cameraStream) return;
    setIsScanning(true);
    setLastScanned(null);
    setIsSignedIn(false);
    setErrorStatus(false);
    setSimilarity(null);
    setMatchProgress(0);
    setStatusMsg('Locking Focus...');

    let progress = 0;
    matchIntervalRef.current = window.setInterval(() => {
      progress += 5;
      setMatchProgress(progress);
      
      if (progress === 30) setStatusMsg('Generating Vertex Signature...');
      if (progress === 70) setStatusMsg('Mapping to Enrollment Database...');

      if (progress >= 100) {
        if (matchIntervalRef.current) clearInterval(matchIntervalRef.current);
        finishMatch(preSelectedMember);
      }
    }, 60);
  };

  const finishMatch = async (preSelectedMember?: Member) => {
    let highestSimilarity = 0;
    try {
      if (!videoRef.current || !canvasRef.current) throw new Error("Hardware Link Error");

      const canvas = canvasRef.current;
      canvas.width = 640;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Canvas Error");

      const video = videoRef.current;
      const size = Math.min(video.videoWidth, video.videoHeight);
      const startX = (video.videoWidth - size) / 2;
      const startY = (video.videoHeight - size) / 2;
      ctx.drawImage(video, startX, startY, size, size, 0, 0, 640, 640);
      
      const currentSignature = generateVisualSignature(canvas);

      const credentialId = await verifyFaceID();
      let bestMatch: Member | undefined = preSelectedMember;

      if (credentialId) {
        bestMatch = members.find(m => m.faceCredentialId === credentialId);
        if (bestMatch) highestSimilarity = 1.0;
      }

      if (!bestMatch) {
        const pool = searchTerm ? members.filter(m => m.fullName.toLowerCase().includes(searchTerm.toLowerCase())) : members;
        
        for (const m of pool) {
          if (m.visualSignature) {
            const score = calculateSimilarity(currentSignature, m.visualSignature);
            if (score > highestSimilarity) {
              highestSimilarity = score;
              bestMatch = m;
            }
          }
        }
      }

      if (bestMatch && highestSimilarity >= 0.70) {
        setLastScanned(bestMatch);
        setSimilarity(highestSimilarity);
        setStatusMsg(`Similarity: ${Math.round(highestSimilarity * 100)}%`);
        setErrorStatus(false);
      } else {
        setStatusMsg('Not in Database');
        setErrorStatus(true);
        setSimilarity(highestSimilarity > 0 ? highestSimilarity : null);
      }
    } catch (err) {
      console.error(err);
      setStatusMsg('Scanner Signal Interrupted');
      setErrorStatus(true);
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfirmSignIn = () => {
    if (lastScanned) {
      onScan(lastScanned.faceCredentialId);
      setIsSignedIn(true);
      setStatusMsg('Sign-In Confirmed');
      setTimeout(() => {
        resetScanner();
      }, 3000);
    }
  };

  const resetScanner = () => {
    setLastScanned(null);
    setIsSignedIn(false);
    setErrorStatus(false);
    setSimilarity(null);
    setMatchProgress(0);
    setStatusMsg('Face Recognition Standby');
  };

  const filteredMembers = members.filter(m => m.fullName.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {cameraError && (
        <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CameraOff className="text-rose-600" size={24} />
            <div>
              <p className="text-sm font-bold text-rose-900">Visual Feed Unavailable</p>
              <p className="text-[11px] text-rose-600 font-medium">{cameraError}</p>
            </div>
          </div>
          <button onClick={initCamera} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold">Retry</button>
        </div>
      )}

      <div className="bg-white p-10 rounded-[4rem] shadow-2xl border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/40 rounded-full -mr-48 -mt-48 blur-3xl -z-10"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-50/20 rounded-full -ml-48 -mb-48 blur-3xl -z-10"></div>
        
        <div className="flex flex-col lg:flex-row gap-12 items-start">
          <div className="flex-1 w-full text-center">
            <h2 className="text-4xl font-black text-slate-900 mb-2 tracking-tighter">Biometric Portal</h2>
            <p className="text-slate-500 mb-10 max-w-md mx-auto font-medium">Automatic visual cross-checking with 70% similarity threshold.</p>

            <div className="relative group mx-auto w-full max-w-md aspect-square">
              <div className={`w-full h-full bg-slate-900 border-[12px] border-white rounded-[5.5rem] shadow-2xl overflow-hidden relative transition-all duration-700 ${isScanning ? 'ring-8 ring-indigo-500 ring-offset-[12px]' : lastScanned ? (isSignedId ? 'ring-8 ring-blue-500 ring-offset-[12px]' : 'ring-8 ring-emerald-500 ring-offset-[12px]') : errorStatus ? 'ring-8 ring-rose-500 ring-offset-[12px]' : 'ring-2 ring-slate-100 ring-offset-[12px]'}`}>
                
                {/* Visual Scanner Feed */}
                <video ref={videoRef} autoPlay playsInline muted className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${isScanning ? 'opacity-70 scale-105 contrast-125 brightness-110' : (lastScanned || errorStatus) ? 'opacity-20 blur-sm grayscale' : 'opacity-90'}`} />
                
                {/* Result Overlay */}
                {(lastScanned || errorStatus) && !isScanning && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-xl animate-in zoom-in duration-500">
                    <div className="flex flex-col items-center p-8 text-center w-full">
                      {lastScanned ? (
                        <>
                          <div className="flex gap-4 mb-6 scale-90">
                            <div className="relative">
                              <img src={lastScanned.facePhoto} className="w-28 h-28 rounded-[2rem] border-4 border-emerald-500 shadow-2xl object-cover" />
                              <span className="absolute -top-3 -left-3 bg-emerald-500 text-white text-[8px] font-black px-2 py-1 rounded-full uppercase">Database Profile</span>
                            </div>
                            <div className="w-[1px] h-28 bg-white/20"></div>
                            <div className="relative">
                               <div className="w-28 h-28 rounded-[2rem] bg-slate-800 border-4 border-indigo-500 overflow-hidden">
                                  <canvas ref={canvasRef} className="w-full h-full object-cover" />
                               </div>
                               <span className="absolute -top-3 -right-3 bg-indigo-500 text-white text-[8px] font-black px-2 py-1 rounded-full uppercase">Current Scan</span>
                            </div>
                          </div>
                          
                          <div className="bg-emerald-500/10 border border-emerald-500/20 px-8 py-4 rounded-[2rem] mb-6 w-full max-w-xs">
                            <p className="text-white font-black text-2xl tracking-tight leading-none mb-2">{lastScanned.fullName}</p>
                            <div className="flex items-center justify-center gap-2">
                               <Activity size={12} className="text-emerald-400" />
                               <p className="text-emerald-400 font-bold text-[10px] uppercase tracking-[0.2em]">{Math.round(similarity! * 100)}% Match Similarity</p>
                            </div>
                          </div>
                          
                          {!isSignedId ? (
                            <div className="flex flex-col gap-3 w-full max-w-xs">
                              <button 
                                onClick={handleConfirmSignIn}
                                className="flex items-center justify-center gap-3 w-full py-5 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-emerald-600 transition-all shadow-2xl shadow-emerald-500/20 active:scale-95 group"
                              >
                                <LogIn size={20} className="group-hover:translate-x-1 transition-transform" />
                                Sign In Now
                              </button>
                              <button 
                                onClick={resetScanner}
                                className="text-white/40 hover:text-white/80 text-[10px] font-black uppercase tracking-[0.2em] py-2 transition-all"
                              >
                                Not {lastScanned.fullName.split(' ')[0]}? Scan Again
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-blue-400 font-black text-sm uppercase tracking-[0.3em] animate-in slide-in-from-bottom-2">
                              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-2">
                                 <CheckCircle2 size={32} />
                              </div>
                              Success: Marked Present
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="w-24 h-24 bg-rose-500/20 text-rose-500 rounded-full flex items-center justify-center mb-6 shadow-2xl border border-rose-500/30">
                            <AlertCircle size={48} />
                          </div>
                          <h3 className="text-white font-black text-2xl mb-2">Not in Database</h3>
                          <p className="text-rose-200 text-[10px] font-medium mb-8 px-6 uppercase tracking-wider">
                            {similarity ? `Match Confidence: ${Math.round(similarity * 100)}% (Requires 70%)` : 'No Facial Profile Found'}
                          </p>
                          <div className="flex flex-col gap-3 w-full max-w-xs">
                            <button 
                              onClick={onNavigateToEnroll}
                              className="flex items-center justify-center gap-3 w-full py-5 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all shadow-xl active:scale-95"
                            >
                              <UserPlus size={18} />
                              New Member Enrolment
                            </button>
                            <button 
                              onClick={resetScanner}
                              className="text-white/40 hover:text-white text-[9px] font-black uppercase tracking-[0.2em] py-2 transition-all"
                            >
                              Dismiss & Try Again
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Scanning HUD */}
                <div className="absolute inset-0 z-20 pointer-events-none">
                  {isScanning && (
                    <>
                      <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-[2px] bg-indigo-400 shadow-[0_0_20px_rgba(129,140,248,1)] animate-[face_2.5s_infinite] opacity-100 z-40"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="grid grid-cols-6 gap-6 opacity-20">
                           {Array.from({length: 24}).map((_, i) => (
                             <div key={i} className="w-1 h-1 bg-indigo-300 rounded-full animate-ping" style={{animationDelay: `${i * 100}ms`}}></div>
                           ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Status Bar */}
                <div className="absolute bottom-12 inset-x-0 z-30 px-12 text-center">
                  <span className={`text-[10px] font-black uppercase tracking-[0.4em] mb-2 block transition-all ${isScanning ? 'text-indigo-400' : lastScanned ? (isSignedId ? 'text-blue-400' : 'text-emerald-400') : errorStatus ? 'text-rose-400' : 'text-white/80'}`}>
                    {statusMsg}
                  </span>
                  {isScanning && (
                    <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-indigo-500 transition-all duration-100" style={{ width: `${matchProgress}%` }}></div>
                    </div>
                  )}
                </div>
              </div>
              
              {!isScanning && !lastScanned && !errorStatus && (
                <button 
                  onClick={() => triggerVisualMatch()}
                  className="absolute inset-0 flex items-center justify-center group"
                >
                  <div className="bg-white/10 hover:bg-white/20 backdrop-blur-md p-10 rounded-full border border-white/20 transition-all active:scale-90 shadow-2xl">
                    <Scan size={64} className="text-white" />
                  </div>
                </button>
              )}

              {(lastScanned || errorStatus) && (
                <button 
                  onClick={resetScanner}
                  className="absolute -top-4 -right-4 bg-white text-slate-800 p-3 rounded-full shadow-2xl border border-slate-100 hover:bg-slate-50 transition-all z-40 active:scale-90"
                >
                  <RefreshCw size={24} className="text-slate-400" />
                </button>
              )}
            </div>
          </div>

          <div className="w-full lg:w-96 space-y-6">
            <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                 <Database size={18} className="text-slate-400" />
                 <h3 className="font-black text-slate-800 text-xs uppercase tracking-[0.2em]">Manual Override</h3>
              </div>
              <input 
                type="text" 
                placeholder="Lookup name manually..." 
                className="w-full px-6 py-4 rounded-[1.5rem] border-none bg-white text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-indigo-100 mb-6 transition-all" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
              />
              <div className="h-64 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {searchTerm ? filteredMembers.map(m => (
                  <button 
                    key={m.id} 
                    onClick={() => triggerVisualMatch(m)} 
                    className="w-full flex items-center gap-4 p-3 rounded-[1.5rem] bg-white hover:bg-indigo-600 hover:text-white group border border-slate-100 transition-all text-left"
                  >
                    {m.facePhoto ? (
                      <img src={m.facePhoto} className="w-12 h-12 rounded-2xl object-cover border-2 border-slate-50 shadow-sm" />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                        <User size={20} className="text-slate-300" />
                      </div>
                    )}
                    <div className="overflow-hidden">
                      <p className="text-sm font-black tracking-tight truncate">{m.fullName}</p>
                      <span className="text-[9px] font-bold uppercase opacity-60 tracking-wider">{m.region}</span>
                    </div>
                  </button>
                )) : (
                  <div className="h-full flex flex-col items-center justify-center opacity-20 py-10">
                    <Target size={48} className="mb-4" />
                    <p className="text-xs font-black uppercase tracking-[0.2em]">Auto-Scan Standby</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-8 bg-indigo-950 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
              <div className="flex items-start gap-4 relative z-10">
                <div className="bg-indigo-500 p-2.5 rounded-xl text-white shadow-lg">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-1">Human Confirmation</p>
                  <p className="text-[11px] text-white/70 font-medium leading-relaxed italic">"Attendance records now require a one-tap verification after successful biometric matching."</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <style>{`
        @keyframes face { 
          0% { transform: translateY(-160px); opacity: 0; } 
          20% { opacity: 1; } 
          80% { opacity: 1; } 
          100% { transform: translateY(160px); opacity: 0; } 
        }
      `}</style>
    </div>
  );
};

export default AttendanceScanner;

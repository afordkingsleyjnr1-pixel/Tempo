
import React, { useState, useEffect } from 'react';
import { ShieldCheck, Laptop, AlertCircle, Lock, Scan } from 'lucide-react';
import { getEngineStatus, BiometricStatus } from '../utils/biometricUtils';

const BiometricStatusIndicator: React.FC = () => {
  const [status, setStatus] = useState<BiometricStatus | null>(null);

  useEffect(() => {
    getEngineStatus().then(setStatus);
    const interval = setInterval(() => getEngineStatus().then(setStatus), 5000);
    return () => clearInterval(interval);
  }, []);

  if (!status) return null;

  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
      status.ready ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : status.policyBlocked ? 'bg-red-50 border-red-100 text-red-700' : 'bg-amber-50 border-amber-100 text-amber-700'
    }`}>
      <div className={`p-2 rounded-lg ${status.ready ? 'bg-emerald-500 text-white' : status.policyBlocked ? 'bg-red-500 text-white' : 'bg-amber-500 text-white shadow-lg'}`}>
        {status.policyBlocked ? <Lock size={16} /> : <Scan size={16} />}
      </div>
      <div className="flex flex-col overflow-hidden">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-widest leading-none">{status.ready ? 'Face Recognition Active' : 'Face Scan Pending'}</span>
          {status.ready ? <ShieldCheck size={10} /> : <AlertCircle size={10} />}
        </div>
        <span className="text-[9px] font-medium opacity-70 truncate">{status.error || 'System Identity Ready'}</span>
      </div>
    </div>
  );
};

export default BiometricStatusIndicator;


import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, Shield, ShieldCheck, LogOut, Clock, Activity, Copy, Check, Building2, Plus, Globe, CloudDownload, CloudUpload, FileJson, AlertTriangle } from 'lucide-react';
import { AuthUser } from '../types';
import { db } from '../utils/db';

interface Props {
  user: AuthUser;
  onLogout: () => void;
  onUserUpdate?: (updatedUser: AuthUser) => void;
}

const Profile: React.FC<Props> = ({ user, onLogout, onUserUpdate }) => {
  const [copied, setCopied] = useState(false);
  const [newChurchId, setNewChurchId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [linkedChurchNames, setLinkedChurchNames] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchLinkedNames = async () => {
      const names: Record<string, string> = {};
      for (const id of user.linkedChurches) {
        const church = await db.getChurchById(id);
        if (church) names[id] = church.churchName;
      }
      setLinkedChurchNames(names);
    };
    fetchLinkedNames();
  }, [user.linkedChurches]);

  const copyId = () => {
    navigator.clipboard.writeText(user.churchId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLinkChurch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChurchId.trim()) return;
    if (newChurchId === user.churchId) {
      setError("You cannot link your own church.");
      return;
    }
    if (user.linkedChurches.includes(newChurchId)) {
      setError("This church is already linked.");
      return;
    }

    setLoading(true);
    setError('');

    try {
      const targetChurch = await db.getChurchById(newChurchId);
      if (targetChurch) {
        const updatedUser = {
          ...user,
          linkedChurches: [...user.linkedChurches, newChurchId]
        };
        await db.updateUser(updatedUser);
        if (onUserUpdate) onUserUpdate(updatedUser);
        setNewChurchId('');
      } else {
        setError("Invalid Church Access ID. Record not found.");
      }
    } catch (err) {
      setError("Failed to link church. System error.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const data = await db.exportFullDatabase();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `temple_cloud_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = event.target?.result as string;
        await db.importDatabase(json);
        alert("Database restored successfully. The platform will now refresh.");
        window.location.reload();
      } catch (err) {
        alert("Invalid backup file format.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Identity Banner */}
      <div className="bg-white rounded-[3.5rem] p-8 lg:p-12 border border-slate-100 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-32 -mt-32 -z-10 blur-3xl"></div>
        
        <div className="flex flex-col md:flex-row items-center gap-10">
          <div className="relative">
            <div className="w-24 h-24 lg:w-32 lg:h-32 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white text-4xl font-black shadow-2xl">
              {user.fullName.charAt(0)}
            </div>
            <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2 rounded-2xl border-4 border-white shadow-lg">
              <ShieldCheck size={20} />
            </div>
          </div>
          
          <div className="text-center md:text-left space-y-2 flex-1">
            <h2 className="text-2xl lg:text-3xl font-black text-slate-900 tracking-tight">{user.fullName}</h2>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-[9px] font-black uppercase tracking-widest">Platform Admin</span>
              <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[9px] font-black uppercase tracking-widest">{user.churchName}</span>
            </div>
          </div>

          <button 
            onClick={onLogout}
            className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-rose-600 transition-all shadow-xl active:scale-95"
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Church Access ID Card */}
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="text-indigo-600" size={22} />
            <h3 className="text-xl font-black text-slate-800">Church Connectivity</h3>
          </div>
          
          <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Your Church Access ID</p>
             <div className="flex items-center justify-between bg-white px-5 py-3 rounded-xl border border-slate-200">
                <span className="font-mono font-bold text-lg text-indigo-700">{user.churchId}</span>
                <button onClick={copyId} className="p-2 hover:bg-slate-50 rounded-lg transition-all text-slate-400">
                  {copied ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
                </button>
             </div>
             <p className="mt-3 text-[10px] text-slate-400 font-medium">Share this ID to grant others Super Admin access.</p>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Mail size={18} />
              </div>
              <div className="overflow-hidden">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Account Email</p>
                <p className="text-sm font-bold text-slate-700 truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Phone size={18} />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Phone</p>
                <p className="text-sm font-bold text-slate-700">{user.phone}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cloud Sync & Backup Section */}
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <CloudDownload className="text-emerald-600" size={22} />
            <h3 className="text-xl font-black text-slate-800">Cloud Backup</h3>
          </div>
          
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            Download your entire database (User accounts & Member records) to manually store it in your Google Drive.
          </p>

          <div className="space-y-3">
            <button 
              onClick={handleExportBackup}
              className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-indigo-600 transition-all active:scale-95"
            >
              <CloudDownload size={18} /> Generate Database Backup
            </button>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-3 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-all"
            >
              <CloudUpload size={18} /> Restore from Backup
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImportBackup} />
          </div>

          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
            <AlertTriangle className="text-amber-500 shrink-0" size={16} />
            <p className="text-[9px] font-bold text-amber-700 leading-normal uppercase">
              Keep your backup files secure. They contain sensitive member biometric signatures and contact data.
            </p>
          </div>
        </div>

        {/* Super Admin Linking Section */}
        <div className="bg-indigo-950 rounded-[3rem] p-10 text-white shadow-2xl space-y-6 relative overflow-hidden md:col-span-2">
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mb-32 blur-3xl"></div>
          
          <div className="flex items-center gap-3 relative z-10">
            <Shield className="text-indigo-400" size={22} />
            <h3 className="text-xl font-black">Super Admin Access Control</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
            <form onSubmit={handleLinkChurch} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-indigo-400 tracking-widest">Link New Church Database</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Enter Access ID (e.g. TPL-XXXXXX)"
                    className="flex-1 bg-white/10 border border-white/10 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-white/30"
                    value={newChurchId}
                    onChange={(e) => setNewChurchId(e.target.value.toUpperCase())}
                  />
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white p-3 rounded-xl transition-all shadow-lg active:scale-95 disabled:opacity-50"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                {error && <p className="text-rose-400 text-[10px] font-bold uppercase">{error}</p>}
              </div>
            </form>

            <div className="space-y-3">
              <p className="text-[10px] font-black uppercase text-indigo-400 tracking-widest">Currently Linked Networks</p>
              {user.linkedChurches.length === 0 ? (
                <p className="text-xs text-white/40 italic">No external databases linked yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                  {user.linkedChurches.map(id => (
                    <div key={id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-[10px] font-black uppercase">
                          {linkedChurchNames[id]?.charAt(0) || 'C'}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold truncate max-w-[100px]">{linkedChurchNames[id] || 'Loading...'}</p>
                          <p className="text-[9px] font-mono text-white/40">{id}</p>
                        </div>
                      </div>
                      <span className="text-[7px] font-black uppercase bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full shrink-0">Active Access</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;


import React, { useState, useMemo } from 'react';
import { Search, Download, Phone, AlertTriangle, HeartHandshake, CheckCircle2, Check, MapPin, Tag, Filter, Calendar, ChevronDown, ShieldOff, Edit2, X, User, Map, Briefcase, Heart, Calendar as CalendarIcon } from 'lucide-react';
import { Member, FilterConfig, Gender, MaritalStatus, EmploymentStatus } from '../types';
import { REGIONS, MARITAL_STATUSES, EMPLOYMENT_STATUSES, CATEGORIES, ROLES, GENDERS } from '../constants';
import { getSundays, getMemberCategory, getAttendanceColor, MONTHS_FULL, getAvailableYears } from '../utils/dateUtils';
import { db } from '../utils/db';

interface Props {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  isReadOnly?: boolean;
}

const Dashboard: React.FC<Props> = ({ members, setMembers, isReadOnly = false }) => {
  const [filters, setFilters] = useState<FilterConfig>({
    regions: [],
    roles: [],
    maritalStatuses: [],
    employmentStatuses: [],
    categories: [],
    searchTerm: '',
    attendanceView: 'all'
  });
  
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]); 
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const sundays = useMemo(() => getSundays(12), []);
  const todayDate = new Date().toISOString().split('T')[0];
  const availableYears = useMemo(() => getAvailableYears(members), [members]);

  const categorizedMembers = useMemo(() => {
    return members.map(m => ({
      ...m,
      currentCategory: getMemberCategory(m.attendance, m.createdAt)
    }));
  }, [members]);

  const filteredMembers = useMemo(() => {
    return categorizedMembers.filter(m => {
      const matchesSearch = !filters.searchTerm || [
        m.fullName, m.contact, m.location, m.role
      ].some(f => f?.toLowerCase().includes(filters.searchTerm.toLowerCase()));

      const matchesAttendanceView = filters.attendanceView === 'all' || 
        m.attendance.some(a => a.date === todayDate && a.present);

      const matchesRegions = filters.regions.length === 0 || filters.regions.includes(m.region);
      const matchesRoles = filters.roles.length === 0 || filters.roles.includes(m.role);
      const matchesMarital = filters.maritalStatuses.length === 0 || filters.maritalStatuses.includes(m.maritalStatus);
      const matchesEmployment = filters.employmentStatuses.length === 0 || filters.employmentStatuses.includes(m.employmentStatus);
      const matchesCategory = filters.categories.length === 0 || filters.categories.includes(m.currentCategory);

      const matchesYear = m.attendance.length === 0 || m.attendance.some(a => new Date(a.date).getFullYear() === selectedYear);
      const matchesMonth = selectedMonths.length === 0 || m.attendance.some(a => {
        const d = new Date(a.date);
        return d.getFullYear() === selectedYear && selectedMonths.includes(d.getMonth()) && a.present;
      });

      return matchesSearch && matchesAttendanceView && matchesRegions && matchesRoles && 
             matchesMarital && matchesEmployment && matchesCategory && matchesYear && matchesMonth;
    });
  }, [categorizedMembers, filters, todayDate, selectedYear, selectedMonths]);

  const toggleFilterOption = (key: keyof FilterConfig, value: string) => {
    setFilters(prev => {
      const current = prev[key];
      if (!Array.isArray(current)) return prev;
      
      const currentArray = current as string[];
      const isIncluded = currentArray.includes(value);
      const next = isIncluded 
        ? currentArray.filter((item: string) => item !== value)
        : [...currentArray, value];
      
      return { 
        ...prev, 
        [key]: next 
      } as FilterConfig;
    });
  };

  const toggleMonthSelection = (idx: number) => {
    setSelectedMonths(prev => 
      prev.includes(idx) ? prev.filter(m => m !== idx) : [...prev, idx]
    );
  };

  const handleExport = () => {
    if (isReadOnly || filteredMembers.length === 0) return;
    const allKeys: string[] = Array.from(new Set(members.flatMap(m => Object.keys(m)) as string[]))
      .filter((k: string) => !['facePhoto', 'visualSignature', 'faceCredentialId'].includes(k));
    
    const headers = allKeys.map(k => k.charAt(0).toUpperCase() + k.slice(1));
    const dataRows = filteredMembers.map(m => {
      return allKeys.map(h => {
        const val = (m as any)[h];
        if (h === 'attendance') return `"${m.attendance.filter(a => a.present).length} Check-ins"`;
        return `"${val || ''}"`;
      }).join(",");
    });

    const csvContent = [headers.join(","), ...dataRows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `temple_database_${todayDate}.csv`;
    link.click();
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    try {
      await db.updateMember(editingMember);
      setMembers(prev => prev.map(m => m.id === editingMember.id ? editingMember : m));
      setEditingMember(null);
    } catch (err) {
      console.error("Failed to update member:", err);
    }
  };

  const MultiSelectGroup = ({ label, options, filterKey, currentValues }: { label: string, options: string[], filterKey: keyof FilterConfig, currentValues: string[] }) => (
    <div className="flex flex-col gap-2 min-w-[140px] flex-1">
      <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-2 mb-2">{label}</h4>
      <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
        {options.map(opt => (
          <label key={opt} className="flex items-center gap-2 cursor-pointer group">
            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${currentValues.includes(opt) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 group-hover:border-indigo-400'}`}>
              {currentValues.includes(opt) && <Check size={10} strokeWidth={4} />}
            </div>
            <input type="checkbox" className="hidden" checked={currentValues.includes(opt)} onChange={() => toggleFilterOption(filterKey, opt)} />
            <span className={`text-[11px] font-bold ${currentValues.includes(opt) ? 'text-indigo-700' : 'text-slate-600'}`}>{opt}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Edit Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 lg:p-8">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setEditingMember(null)}></div>
          <div className="relative bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 lg:p-12">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="bg-indigo-100 p-3 rounded-2xl text-indigo-600"><Edit2 size={24} /></div>
                  <h3 className="text-2xl font-black text-slate-900">Edit Member Info</h3>
                </div>
                <button onClick={() => setEditingMember(null)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors"><X size={20} /></button>
              </div>

              <form onSubmit={handleUpdateMember} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><User size={10}/> Full Name</label>
                  <input required value={editingMember.fullName} onChange={e => setEditingMember({...editingMember, fullName: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Phone</label>
                  <input required value={editingMember.contact} onChange={e => setEditingMember({...editingMember, contact: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Gender</label>
                  <select value={editingMember.gender} onChange={e => setEditingMember({...editingMember, gender: e.target.value as Gender})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold">
                    {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><CalendarIcon size={10}/> Date of Birth</label>
                  <input required type="date" value={editingMember.dob} onChange={e => setEditingMember({...editingMember, dob: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Church Role</label>
                  <select value={editingMember.role} onChange={e => setEditingMember({...editingMember, role: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold">
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Map size={10}/> Residential Area</label>
                  <input required value={editingMember.location} onChange={e => setEditingMember({...editingMember, location: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold focus:ring-2 focus:ring-indigo-500" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2">Region</label>
                  <select value={editingMember.region} onChange={e => setEditingMember({...editingMember, region: e.target.value})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold">
                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Heart size={10}/> Marital Status</label>
                  <select value={editingMember.maritalStatus} onChange={e => setEditingMember({...editingMember, maritalStatus: e.target.value as MaritalStatus})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold">
                    {MARITAL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-2 flex items-center gap-1"><Briefcase size={10}/> Employment Status</label>
                  <select value={editingMember.employmentStatus} onChange={e => setEditingMember({...editingMember, employmentStatus: e.target.value as EmploymentStatus})} className="w-full h-12 px-5 rounded-xl bg-slate-50 border-none font-bold">
                    {EMPLOYMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="md:col-span-2 pt-6 flex gap-4">
                  <button type="button" onClick={() => setEditingMember(null)} className="flex-1 h-14 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase text-xs tracking-widest">Cancel</button>
                  <button type="submit" className="flex-[2] h-14 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-indigo-100">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-3 lg:gap-4 lg:items-center justify-between bg-white p-4 lg:p-6 rounded-[1.5rem] lg:rounded-[2rem] border border-slate-200 shadow-sm">
        <div className="relative w-full lg:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" placeholder="Search records..."
            className="w-full pl-12 pr-4 py-3 lg:py-4 rounded-2xl border border-slate-100 bg-slate-50 focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm"
            value={filters.searchTerm} onChange={(e) => setFilters(f => ({...f, searchTerm: e.target.value}))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:gap-3">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 lg:px-5 py-3 rounded-2xl font-black text-[10px] uppercase transition-all shadow-md ${showFilters ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-100'}`}
          >
            <Filter size={16} /> Filters
          </button>
          <div className="flex bg-slate-100 p-1 rounded-2xl flex-1 lg:flex-none">
            <button 
              onClick={() => setFilters(f => ({...f, attendanceView: 'all'}))} 
              className={`flex-1 px-8 py-2 rounded-xl text-[9px] font-black uppercase transition-all whitespace-nowrap ${filters.attendanceView === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setFilters(f => ({...f, attendanceView: 'present_today'}))} 
              className={`flex-1 px-8 py-2 rounded-xl text-[9px] font-black uppercase transition-all whitespace-nowrap ${filters.attendanceView === 'present_today' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Present
            </button>
          </div>
          {isReadOnly ? (
            <div className="flex items-center gap-2 px-6 py-3 bg-slate-100 text-slate-400 rounded-2xl font-black text-[10px] uppercase cursor-not-allowed">
              <ShieldOff size={16} /> View Only
            </div>
          ) : (
            <button onClick={handleExport} className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase hover:bg-black transition-all shadow-lg flex-1 lg:flex-none">
              <Download size={16} /> Export
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-4 bg-white p-4 lg:px-6 lg:py-4 rounded-[1.5rem] lg:rounded-[2rem] border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Calendar size={18} className="text-slate-400" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] whitespace-nowrap">Timeframe Filter:</span>
        </div>

        <div className="flex items-center gap-2 w-full">
          <div className="relative flex-1 md:flex-none">
            <button 
              onClick={() => setIsMonthOpen(!isMonthOpen)}
              className="w-full md:w-48 flex items-center justify-between gap-3 px-5 py-2.5 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-400 transition-all text-left"
            >
              <span className="text-[11px] font-bold text-slate-700 truncate">
                {selectedMonths.length === 0 ? 'All Months' : `${selectedMonths.length} Selected`}
              </span>
              <ChevronDown size={14} className={`text-slate-400 transition-transform ${isMonthOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isMonthOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsMonthOpen(false)}></div>
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 z-50 animate-in slide-in-from-top-2">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-50 pb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Months</span>
                    <button onClick={() => setSelectedMonths([])} className="text-[10px] font-black text-indigo-600 uppercase">Clear</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                    {MONTHS_FULL.map((m, i) => (
                      <button 
                        key={m} 
                        onClick={() => toggleMonthSelection(i)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-[10px] font-bold transition-all ${selectedMonths.includes(i) ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                      >
                        {m} {selectedMonths.includes(i) && <Check size={10} />}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative flex-1 md:flex-none">
            <div className="w-full md:w-32 flex items-center gap-3 px-5 py-2.5 bg-slate-50 rounded-xl border border-slate-100">
               <select 
                 value={selectedYear}
                 onChange={(e) => setSelectedYear(Number(e.target.value))}
                 className="w-full bg-transparent border-none text-[11px] font-black text-indigo-600 outline-none cursor-pointer p-0"
               >
                 {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
               </select>
            </div>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white p-6 lg:p-10 rounded-[1.5rem] lg:rounded-[2.5rem] border border-slate-200 shadow-xl animate-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-8">
            <MultiSelectGroup label="Role" options={ROLES} filterKey="roles" currentValues={filters.roles} />
            <MultiSelectGroup label="Status" options={CATEGORIES} filterKey="categories" currentValues={filters.categories} />
            <MultiSelectGroup label="Region" options={REGIONS} filterKey="regions" currentValues={filters.regions} />
            <MultiSelectGroup label="Marital" options={MARITAL_STATUSES} filterKey="maritalStatuses" currentValues={filters.maritalStatuses} />
            <MultiSelectGroup label="Work" options={EMPLOYMENT_STATUSES} filterKey="employmentStatuses" currentValues={filters.employmentStatuses} />
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
             <button onClick={() => setShowFilters(false)} className="w-full md:w-auto px-10 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all">Apply Filters</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[1.5rem] lg:rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left min-w-[1200px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Member Identity</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Contact Info</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Classification</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Location</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Recent Activity</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Status</th>
                {!isReadOnly && <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map(m => {
                const joinedDate = m.createdAt.split('T')[0];
                return (
                  <tr key={m.id} className="hover:bg-indigo-50/20 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <img src={m.facePhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.id}`} className="w-10 h-10 lg:w-12 lg:h-12 rounded-2xl object-cover border border-slate-100" />
                        <p className="font-black text-slate-900 text-sm">{m.fullName}</p>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-600 font-bold text-xs"><Phone size={12} className="text-slate-400" /> {m.contact}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 font-black text-indigo-700 text-[10px] lg:text-xs uppercase tracking-tight"><Tag size={12} /> {m.role}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-500 text-[11px] font-medium"><MapPin size={12} className="shrink-0" /> {m.location}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-wrap gap-1.5">
                        {sundays.map((s, i) => {
                          const present = m.attendance.some(a => a.date === s && a.present);
                          const isAfterJoined = s >= joinedDate;
                          let color = 'bg-slate-100';
                          if (present) color = 'bg-emerald-400';
                          else if (isAfterJoined) {
                            const precedingSundays = sundays.slice(0, i + 1).reverse();
                            let missedCount = 0;
                            for (const date of precedingSundays) {
                              if (date < joinedDate) break;
                              if (!m.attendance.some(a => a.date === date && a.present)) missedCount++;
                              else break;
                            }
                            color = getAttendanceColor(missedCount);
                          }
                          return <div key={s} className={`w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-md ${color} transition-colors`} />;
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                        m.currentCategory === 'Regular' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                        m.currentCategory === 'Need follow up' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                        'bg-rose-50 text-rose-600 border-rose-100'
                      }`}>
                        {m.currentCategory}
                      </span>
                    </td>
                    {!isReadOnly && (
                      <td className="px-8 py-5 text-right">
                        <button 
                          onClick={() => setEditingMember(m)}
                          className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                          title="Edit Member"
                        >
                          <Edit2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

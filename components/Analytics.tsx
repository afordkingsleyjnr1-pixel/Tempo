
import React, { useMemo, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { Calendar, Filter, Layers, Clock, Users, MapPin, ChevronDown, Check, X, Download } from 'lucide-react';
import { Member } from '../types';
import { REGIONS } from '../constants';
import { getAvailableYears, getSundaysInMonth, MONTHS_FULL } from '../utils/dateUtils';

interface Props {
  members: Member[];
  // Added isReadOnly prop to match usage in App.tsx
  isReadOnly?: boolean;
}

const Analytics: React.FC<Props> = ({ members, isReadOnly = false }) => {
  const [reportType, setReportType] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedMonths, setSelectedMonths] = useState<number[]>([new Date().getMonth()]);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);

  const availableYears = useMemo(() => getAvailableYears(members), [members]);

  const toggleMonth = (idx: number) => {
    setSelectedMonths(prev => 
      prev.includes(idx) 
        ? (prev.length > 1 ? prev.filter(m => m !== idx) : prev) 
        : [...prev, idx].sort((a, b) => a - b)
    );
  };

  // Data filtered by the selected time range
  const filteredTrendData = useMemo(() => {
    if (reportType === 'monthly') {
      const allSundays = selectedMonths.flatMap(mIdx => getSundaysInMonth(new Date().getFullYear(), mIdx));
      return allSundays.map(sunday => ({
        label: sunday.split('-').slice(1).reverse().join('/'),
        attendees: members.filter(m => m.attendance.some(a => a.date === sunday && a.present)).length,
        fullDate: sunday
      })).sort((a, b) => a.fullDate.localeCompare(b.fullDate));
    } else {
      return MONTHS_FULL.map((mName, mIdx) => {
        const total = members.reduce((acc, member) => {
          const presentCount = member.attendance.filter(a => {
            const d = new Date(a.date);
            return d.getFullYear() === selectedYear && d.getMonth() === mIdx && a.present;
          }).length;
          return acc + presentCount;
        }, 0);
        return {
          label: mName.substring(0, 3),
          attendees: total,
          fullLabel: mName
        };
      });
    }
  }, [members, reportType, selectedMonths, selectedYear]);

  const regionsData = useMemo(() => {
    return REGIONS.map(region => {
      const regionMembers = members.filter(m => m.region === region);
      const totalAttendance = regionMembers.reduce((acc, m) => {
        const filtered = m.attendance.filter(a => {
          const d = new Date(a.date);
          if (reportType === 'monthly') {
            return d.getFullYear() === new Date().getFullYear() && selectedMonths.includes(d.getMonth()) && a.present;
          } else {
            return d.getFullYear() === selectedYear && a.present;
          }
        }).length;
        return acc + filtered;
      }, 0);

      return {
        name: region,
        count: regionMembers.length,
        attendance: totalAttendance
      };
    }).filter(r => r.count > 0 || r.attendance > 0);
  }, [members, reportType, selectedMonths, selectedYear]);

  const genderDistribution = useMemo(() => {
    const male = members.filter(m => m.gender === 'Male').length;
    const female = members.filter(m => m.gender === 'Female').length;
    return [
      { name: 'Male', value: male },
      { name: 'Female', value: female }
    ].filter(g => g.value > 0);
  }, [members]);

  const exportAnalyticsToExcel = () => {
    let csvContent = "";
    
    // Header for Report Metadata
    csvContent += `Report Type,${reportType.toUpperCase()}\n`;
    csvContent += `Period,${reportType === 'monthly' ? selectedMonths.map(m => MONTHS_FULL[m]).join('|') : selectedYear}\n\n`;

    // Section 1: Attendance Trend
    csvContent += "ATTENDANCE TREND DATA\n";
    csvContent += "Period,Attendees\n";
    filteredTrendData.forEach(item => {
      csvContent += `${item.label},${item.attendees}\n`;
    });
    csvContent += "\n";

    // Section 2: Regional Performance
    csvContent += "REGIONAL PARTICIPATION DATA\n";
    csvContent += "Region,Total Members,Total Check-ins\n";
    regionsData.forEach(region => {
      csvContent += `${region.name},${region.count},${region.attendance}\n`;
    });
    csvContent += "\n";

    // Section 3: Gender Census
    csvContent += "GENDER CENSUS DATA\n";
    csvContent += "Gender,Count\n";
    genderDistribution.forEach(item => {
      csvContent += `${item.name},${item.value}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split('T')[0];
    
    link.setAttribute("href", url);
    link.setAttribute("download", `church_analytics_report_${reportType}_${dateStr}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Analytics Filter Header */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 z-30 relative">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-lg">
            <Layers size={24} />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Report Configuration</h2>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Advanced Temporal Filtering</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Export Button */}
          <button 
            onClick={exportAnalyticsToExcel}
            className="flex items-center gap-2 px-5 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg active:scale-95"
          >
            <Download size={14} /> Export Report
          </button>

          {/* Report Type Toggle */}
          <div className="bg-slate-100 p-1.5 rounded-2xl flex gap-2">
            <button 
              onClick={() => setReportType('monthly')}
              className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${reportType === 'monthly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Monthly
            </button>
            <button 
              onClick={() => setReportType('yearly')}
              className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${reportType === 'yearly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Yearly
            </button>
          </div>

          {/* Monthly Filter Dropdown */}
          {reportType === 'monthly' && (
            <div className="relative">
              <button 
                onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                className="flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl hover:bg-slate-100 transition-all min-w-[180px]"
              >
                <Calendar size={16} className="text-indigo-600" />
                <div className="flex-1 text-left">
                  <span className="text-[8px] font-black text-slate-400 uppercase leading-none block mb-1">Select Months</span>
                  <span className="text-xs font-black text-slate-800 truncate block max-w-[120px]">
                    {selectedMonths.length === 12 ? 'All Year' : selectedMonths.map(m => MONTHS_FULL[m].substring(0, 3)).join(', ')}
                  </span>
                </div>
                <ChevronDown size={14} className={`text-slate-400 transition-transform ${isMonthDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMonthDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsMonthDropdownOpen(false)}></div>
                  <div className="absolute top-full right-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 z-20 animate-in slide-in-from-top-2">
                    <div className="flex items-center justify-between mb-3 px-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Months</span>
                      <button onClick={() => setSelectedMonths(MONTHS_FULL.map((_, i) => i))} className="text-[10px] font-black text-indigo-600 uppercase hover:underline">Select All</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto custom-scrollbar p-1">
                      {MONTHS_FULL.map((m, i) => (
                        <button 
                          key={m} 
                          onClick={() => toggleMonth(i)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${selectedMonths.includes(i) ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                        >
                          {m}
                          {selectedMonths.includes(i) && <Check size={12} />}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Yearly Filter Dropdown */}
          {reportType === 'yearly' && (
            <div className="relative">
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl min-w-[160px]">
                <Clock size={16} className="text-indigo-600" />
                <div className="flex-1 text-left">
                  <span className="text-[8px] font-black text-slate-400 uppercase leading-none block mb-1">Reporting Year</span>
                  <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="bg-transparent border-none text-xs font-black text-slate-800 focus:ring-0 cursor-pointer p-0 h-4 w-full"
                  >
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Region Distribution */}
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <MapPin className="text-indigo-600" size={20} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Regional Participation</h3>
            </div>
            <span className="text-[10px] font-black text-indigo-400 bg-indigo-50 px-3 py-1 rounded-full uppercase">Current Filter</span>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionsData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                <YAxis fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: '#f8fafc', radius: 12}}
                  contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px'}}
                />
                <Bar dataKey="attendance" fill="#6366f1" radius={[12, 12, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dynamic Trend Graph */}
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Clock className="text-emerald-600" size={20} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">
                {reportType === 'monthly' ? 'Selective Month Trend' : 'Annual Growth View'}
              </h3>
            </div>
            <span className="text-[10px] font-black text-emerald-400 bg-emerald-50 px-3 py-1 rounded-full uppercase">
              {reportType === 'monthly' ? `${selectedMonths.length} Months` : `Full Year ${selectedYear}`}
            </span>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredTrendData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAttendees" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                <YAxis fontSize={10} fontWeight={900} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px'}}
                />
                <Area type="monotone" dataKey="attendees" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorAttendees)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <Users className="text-pink-500" size={20} />
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Gender Census</h3>
          </div>
          <div className="flex-1 min-h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={genderDistribution}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={8}
                  dataKey="value"
                  stroke="none"
                >
                  {genderDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === 'Male' ? '#6366f1' : '#ec4899'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Active Region Performance</h3>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Efficiency Metrics</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {regionsData.map((r, i) => (
              <div key={r.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 hover:border-indigo-200 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-indigo-100 shadow-lg group-hover:scale-110 transition-transform">
                    {r.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-black text-slate-700 text-sm">{r.name}</span>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{r.count} Total Members</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-black text-indigo-600">{r.attendance} check-ins</span>
                  <div className="w-24 h-1.5 bg-slate-200 rounded-full mt-1 overflow-hidden">
                    <div 
                      className="h-full bg-indigo-50 transition-all duration-1000" 
                      style={{ width: `${Math.min(100, (r.attendance / (r.count * (reportType === 'monthly' ? selectedMonths.length * 4 : 52) || 1)) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;

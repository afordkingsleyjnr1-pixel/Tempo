
import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, Phone, LogIn, UserPlus, Church, ShieldCheck, Building2, ExternalLink } from 'lucide-react';
import { db } from '../utils/db';
import { AuthUser } from '../types';

interface Props {
  onLogin: (user: AuthUser) => void;
}

const generateChurchId = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TPL-${result}`;
};

const Auth: React.FC<Props> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    churchName: '',
    password: '',
    confirmPassword: ''
  });

  // Ensure deep linking redirects to auth if no user is found
  useEffect(() => {
    const user = localStorage.getItem('gt_auth_user');
    if (!user) {
      // Logic for shared link handling - strictly enforce landing on Auth
      setIsLogin(true);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // identifier is now labeled "Username/Email/ID"
        const user = await db.getUserByEmailOrPhone(formData.email);
        if (user && user.password === formData.password) {
          onLogin(user);
        } else {
          setError('Invalid credentials. Please try again.');
        }
      } else {
        if (formData.password !== formData.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        const newUser: AuthUser = {
          id: Math.random().toString(36).substr(2, 9),
          churchId: generateChurchId(),
          fullName: `${formData.firstName} ${formData.lastName}`.trim(),
          email: formData.email,
          phone: formData.phone,
          churchName: formData.churchName,
          password: formData.password,
          linkedChurches: []
        };

        await db.registerUser(newUser);
        onLogin(newUser);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-[2rem] text-white shadow-2xl mb-6">
            <Church size={40} />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Temple</h1>
          <p className="text-slate-500 font-medium mt-2 tracking-tight italic">Central Registry & Management Platform</p>
        </div>

        <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-100">
          <div className="flex gap-4 p-1 bg-slate-100 rounded-2xl mb-8">
            <button 
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all ${isLogin ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all ${!isLogin ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      required name="firstName" type="text" placeholder="First Name"
                      className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                      value={formData.firstName} onChange={handleChange}
                    />
                  </div>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      required name="lastName" type="text" placeholder="Last Name"
                      className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                      value={formData.lastName} onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    required name="churchName" type="text" placeholder="Church"
                    className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                    value={formData.churchName} onChange={handleChange}
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    required name="phone" type="tel" placeholder="Phone"
                    className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                    value={formData.phone} onChange={handleChange}
                  />
                </div>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    required name="email" type="email" placeholder="Email"
                    className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                    value={formData.email} onChange={handleChange}
                  />
                </div>
              </>
            )}
            
            {isLogin && (
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  required name="email" type="text" placeholder="Username/Email/ID"
                  className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                  value={formData.email} onChange={handleChange}
                />
              </div>
            )}

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                required name="password" type="password" placeholder="Password"
                className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                value={formData.password} onChange={handleChange}
              />
            </div>

            {!isLogin && (
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  required name="confirmPassword" type="password" placeholder="Confirm Password"
                  className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border-none focus:ring-4 focus:ring-indigo-100 font-bold text-sm"
                  value={formData.confirmPassword} onChange={handleChange}
                />
              </div>
            )}

            {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center bg-rose-50 py-2 rounded-xl border border-rose-100">{error}</p>}

            <button 
              disabled={loading}
              className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 mt-4"
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
            </button>
          </form>
        </div>
        
        <div className="mt-8 flex items-center justify-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">
          <ShieldCheck size={14} />
          Secure Biometric Cloud Network
        </div>
      </div>
    </div>
  );
};

export default Auth;

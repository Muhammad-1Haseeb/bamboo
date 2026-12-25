import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, User, Phone, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, signUp, isAuthenticated, isStaff } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  // If already authenticated as staff, redirect straight to /admin
  React.useEffect(() => {
    if (isAuthenticated && isStaff) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, isStaff, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password);
        if (error) {
          setErrorMsg(error.message);
        } else {
          navigate('/admin', { replace: true });
        }
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        const { error } = await signUp(email, password, fullName, phone);
        if (error) {
          setErrorMsg(error.message);
        } else {
          setSignupSuccess(true);
          setTimeout(() => {
            navigate('/admin', { replace: true });
          }, 1500);
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-[#3B2A1E]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#6B4A32] text-[#FFFDF9] text-2xl shadow-warm mb-2">
          🎋
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold font-heading text-[#3B2A1E]">
          Bamboo Bites Operations
        </h1>
        <p className="text-xs text-[#7A6455] font-body">
          Restricted management portal for Restaurant Owner, Captains &amp; Kitchen
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-[#FFFDF9] py-8 px-6 sm:px-10 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-6">
          {/* Tab Selector: Sign In vs First-Time Setup */}
          <div className="flex rounded-full bg-[#F3EBE0] p-1 text-xs font-medium border border-[#E8DCCB]">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 rounded-full transition ${
                mode === 'signin'
                  ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                  : 'text-[#7A6455] hover:text-[#3B2A1E]'
              }`}
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 rounded-full transition ${
                mode === 'signup'
                  ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                  : 'text-[#7A6455] hover:text-[#3B2A1E]'
              }`}
            >
              Owner Registration
            </button>
          </div>

          {signupSuccess ? (
            <div className="p-4 rounded-xl bg-[#EDF2E8] border border-[#7A8B5C]/30 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-[#7A8B5C] mx-auto" />
              <h3 className="text-sm font-semibold text-[#3B2A1E]">Account Created!</h3>
              <p className="text-xs text-[#7A6455]">
                Your owner profile has been initialized in Supabase. Redirecting to Admin Dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-body">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#F9EBE6] border border-[#C2674A]/30 text-[#C2674A] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-left">
                    <span className="font-semibold block">{errorMsg}</span>
                    {errorMsg.toLowerCase().includes('not confirmed') && (
                      <p className="text-[11px] text-[#7A6455] leading-relaxed">
                        Your Supabase project requires email confirmation. You can confirm via your email link, run <code className="bg-[#FAF6F0] px-1 py-0.5 rounded text-[#3B2A1E]">supabase/auth_admin_user.sql</code> in your Supabase SQL editor to auto-confirm, or disable &ldquo;Confirm email&rdquo; in Supabase Dashboard (Authentication &gt; Providers &gt; Email).
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-[#7A6455] font-medium mb-1">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Asad Ullah (Owner)"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#7A6455] font-medium mb-1">Mobile Phone (Optional)</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@bamboobites.pk"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    minLength={6}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
              </div>

              {mode === 'signup' && (
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB] text-[11px] text-[#7A6455]">
                  <span className="font-semibold text-[#3B2A1E] block mb-0.5">Note:</span>
                  New accounts are created as customers. After signup, run supabase/auth_admin_user.sql with your email to grant Owner access.
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs flex items-center justify-center gap-2 shadow-warm min-h-[44px] transition active:scale-[0.98] disabled:opacity-50"
              >
                <span>{isLoading ? 'Processing...' : mode === 'signin' ? 'Sign In to Operations' : 'Register Restaurant Owner'}</span>
                <ArrowRight className="w-4 h-4 text-[#EADBC9]" />
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-[#E8DCCB] text-center">
            <Link
              to="/"
              className="text-xs text-[#7A6455] hover:text-[#3B2A1E] font-medium transition"
            >
              ← Back to Customer Dining Menu
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

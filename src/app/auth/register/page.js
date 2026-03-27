'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import { Sparkles, Mail, Lock, User } from 'lucide-react';
import { hasPendingPolicy } from '@/lib/generated-policy';
import Logo from '@/components/Logo';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Minor validation from user context (name should not have numbers)
    const hasNumber = /\d/.test(name);
    if (hasNumber) {
      toast.error('Name must not contain numbers', { id: 'validation-error' });
      setLoading(false);
      return;
    }

    try {
      const pendingQuery = hasPendingPolicy() ? '?pendingPolicy=true' : '';
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/auth/callback${pendingQuery}`,
        }
      });
      if (error) throw error;
      
      if (data?.user?.identities?.length === 0) {
        toast.error('Email already in use.');
        return;
      }

      // Check if email confirmation is required (session will be null)
      if (data.user && !data.session) {
        toast.success('Check your email for the confirmation link!', { duration: 6000 });
        router.push('/auth/login');
      } else {
        toast.success('Account created successfully!');
        router.push(hasPendingPolicy() ? '/output' : '/dashboard');
      }
    } catch (error) {
      toast.error(error.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async () => {
    try {
      const pendingQuery = hasPendingPolicy() ? '?pendingPolicy=true' : '';
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/auth/callback${pendingQuery}`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) throw error;
    } catch (error) {
      toast.error('Google login failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fe] flex flex-col items-center justify-center p-6 relative overflow-hidden font-manrope">
      {/* Cinematic Background Elements */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#0058bc]/5 rounded-full blur-[120px] animate-float-slow" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#c1e8ff]/10 rounded-full blur-[120px] animate-float-delayed" />
      
      <div className="w-full max-w-lg relative z-10 py-12 animate-fade-in-up">
        <Link href="/" className="flex justify-center items-center gap-4 mb-10 group">
          <Logo className="w-20 h-20 transition-all group-hover:scale-110" />
          <span className="font-space-grotesk font-bold text-3xl text-[#001a41] tracking-tight">TermsGenie</span>
        </Link>

        <div className="glass-card rounded-[2.5rem] p-10 md:p-12 border-white/40 shadow-[0_40px_100px_-20px_rgba(0,88,188,0.12)]">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-[#001a41] mb-3 tracking-tight">Create Account</h1>
            <p className="text-[#52606d] font-medium">Get started with AI-powered legal policies.</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-6">
            <div className="space-y-2">
               <label className="text-[10px] font-bold text-[#717786] uppercase tracking-[0.2em] ml-1">Full Name</label>
               <div className="relative group">
                 <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors group-focus-within:text-[#0058bc]">
                   <User className="h-5 w-5 text-[#717786]" />
                 </div>
                 <input 
                   required 
                   type="text" 
                   value={name} 
                   onChange={(e) => setName(e.target.value)} 
                   className="w-full bg-[#f1f4f9] border border-transparent rounded-[1.25rem] pl-14 pr-6 py-4.5 focus:outline-none focus:bg-white focus:border-[#0058bc]/20 focus:ring-4 focus:ring-[#0058bc]/5 transition-all font-medium text-[#001a41]" 
                   placeholder="John Doe" 
                 />
               </div>
            </div>

            <div className="space-y-2">
               <label className="text-[10px] font-bold text-[#717786] uppercase tracking-[0.2em] ml-1">Email Address</label>
               <div className="relative group">
                 <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors group-focus-within:text-[#0058bc]">
                   <Mail className="h-5 w-5 text-[#717786]" />
                 </div>
                 <input 
                   required 
                   type="email" 
                   value={email} 
                   onChange={(e) => setEmail(e.target.value)} 
                   className="w-full bg-[#f1f4f9] border border-transparent rounded-[1.25rem] pl-14 pr-6 py-4.5 focus:outline-none focus:bg-white focus:border-[#0058bc]/20 focus:ring-4 focus:ring-[#0058bc]/5 transition-all font-medium text-[#001a41]" 
                   placeholder="you@example.com" 
                 />
               </div>
            </div>

            <div className="space-y-2">
               <label className="text-[10px] font-bold text-[#717786] uppercase tracking-[0.2em] ml-1">Password</label>
               <div className="relative group">
                 <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors group-focus-within:text-[#0058bc]">
                   <Lock className="h-5 w-5 text-[#717786]" />
                 </div>
                 <input 
                   required 
                   type="password" 
                   value={password} 
                   onChange={(e) => setPassword(e.target.value)} 
                   className="w-full bg-[#f1f4f9] border border-transparent rounded-[1.25rem] pl-14 pr-6 py-4.5 focus:outline-none focus:bg-white focus:border-[#0058bc]/20 focus:ring-4 focus:ring-[#0058bc]/5 transition-all font-medium text-[#001a41]" 
                   placeholder="••••••••" 
                   minLength="6" 
                 />
               </div>
            </div>

            <button disabled={loading} type="submit" className="w-full btn-primary px-8 py-5 rounded-2xl font-bold text-lg flex justify-center items-center gap-3">
              {loading ? <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" /> : <>Deploy Account <Sparkles className="w-5 h-5" /></>}
            </button>
          </form>

          <div className="mt-12 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#c1c6d7]/30"></div>
            </div>
            <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-widest">
              <span className="px-4 bg-white/50 backdrop-blur-sm text-[#717786]">Protocol Bypass</span>
            </div>
          </div>

          <button onClick={handleOAuth} type="button" className="mt-8 w-full flex items-center justify-center gap-3 bg-white border border-[#c1c6d7]/40 px-8 py-4 rounded-2xl text-[#001a41] font-bold hover:bg-[#f1f4f9] hover:border-[#0058bc]/20 transition-all shadow-sm">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>
        </div>

        <p className="text-center mt-10 text-[#52606d] font-medium">
          Already synced? <Link href="/auth/login" className="text-[#0058bc] font-bold hover:underline transition-all">Establish Connection</Link>
        </p>
      </div>
    </div>
  );
}

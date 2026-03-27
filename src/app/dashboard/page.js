'use client';

import React, { useEffect, useEffectEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { FileText, Download, Eye, LogOut, Plus, Sparkles, User, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { canExportPdf } from '@/lib/entitlements';
import Logo from '@/components/Logo';
import {
  CURRENT_POLICY_ID_KEY,
  setPendingPolicyFlag,
  writeGeneratedPolicy,
} from '@/lib/generated-policy';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, logout, profile, plan } = useAuth();
  const [policies, setPolicies] = useState([]);
  const [isLoadingPolicies, setIsLoadingPolicies] = useState(true);
  const [usage, setUsage] = useState(null);
  const [usageError, setUsageError] = useState('');

  const fetchPolicies = useEffectEvent(async () => {
    setIsLoadingPolicies(true);
    try {
      const res = await fetch(`/api/policies?userId=${encodeURIComponent(user.id)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch policies.');
      }

      setPolicies(data.policies || []);
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to fetch policies.');
    } finally {
      setIsLoadingPolicies(false);
    }
  });

  const fetchUsage = useEffectEvent(async () => {
    try {
      const res = await fetch('/api/usage', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load usage.');
      }

      setUsage(data.usage || null);
      setUsageError('');
    } catch (error) {
      console.error(error);
      setUsageError(error.message || 'Failed to load usage.');
    }
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    } else if (user) {
      fetchPolicies();
      fetchUsage();
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/');
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to log out');
    }
  };

  const handleDownloadPDF = async (policyText) => {
    const toastId = toast.loading('Generating PDF...');
    try {
      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: policyText }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to generate PDF');
      }
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TermsGenie_Policy.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF Downloaded!', { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to download PDF', { id: toastId });
    }
  };

  const handleView = (policy) => {
    localStorage.setItem(CURRENT_POLICY_ID_KEY, policy.id);
    writeGeneratedPolicy({
      policy: policy.policy_text || '',
      generatedAt: policy.created_at ? new Date(policy.created_at).getTime() : Date.now(),
      userId: user.id,
      productName: policy.product_name || '',
      policyType: policy.policy_type || '',
      inputData: policy.input_data || null,
      pendingSave: false,
    });
    setPendingPolicyFlag(false);
    router.push('/output');
  };

  const handlePlanChange = async (nextPlan) => {
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: nextPlan }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update plan.');
      }

      toast.success(`Plan set to ${nextPlan}.`);
      window.location.reload();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to update plan.');
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#f7f9fe] flex items-center justify-center">
         <div className="w-12 h-12 rounded-full border-4 border-[#d5e4f4] border-t-[#0058bc] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9fe] text-[#001a41] font-manrope pb-24">
      {/* Dashboard Header */}
      <nav className="sticky top-0 z-50 w-full glass-nav flex justify-center">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between w-full">
          <Link href="/" className="flex items-center gap-4 group">
            <Logo className="w-14 h-14 transition-transform group-hover:scale-110" />
            <span className="font-space-grotesk font-bold text-3xl tracking-tight text-[#001a41]">TermsGenie</span>
          </Link>
          
          <div className="flex items-center gap-6">
            <div className="hidden md:flex flex-col items-end">
               <span className="text-sm font-bold text-[#001a41]">{profile?.full_name || user.user_metadata?.full_name || 'User'}</span>
               <span className="text-xs text-[#717786] font-medium">{user.email}</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#c1e8ff]/30 border border-[#0058bc]/10 flex items-center justify-center shadow-inner">
              <User className="w-5 h-5 text-[#0058bc]" />
            </div>
            <div className="w-px h-8 bg-[#c1c6d7]/40"></div>
            <button onClick={handleLogout} className="text-[#717786] hover:text-[#ba1a1a] transition-colors flex items-center gap-2 font-bold text-sm uppercase tracking-wider">
               <LogOut className="w-4 h-4" />
               <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-16">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0058bc]/5 border border-[#0058bc]/10 mb-4">
              <div className="w-2 h-2 rounded-full bg-[#0058bc] animate-pulse" />
              <span className="text-[10px] font-bold text-[#0058bc] uppercase tracking-[0.2em]">Dashboard</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-[#001a41] tracking-tight">System Dashboard</h1>
            <p className="text-lg text-[#52606d] font-medium mt-2">Manage your generated legal policies.</p>
          </div>
          <Link href="/#generate" className="btn-primary flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-bold text-lg">
            <Plus className="w-5 h-5" /> Create New Policy
          </Link>
        </div>

        {/* Stats Grid - HUD Style */}
        <div className="mb-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="glass-card p-10 rounded-3xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
               <Sparkles className="w-24 h-24 text-[#0058bc]" />
            </div>
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#717786] mb-6">Subscription Tier</p>
              <div className="flex items-center gap-4 mb-4">
                <h2 className="text-4xl font-bold text-[#001a41] capitalize">{plan}</h2>
                <div className="px-3 py-1 rounded-full bg-[#0058bc] text-white text-[10px] font-bold uppercase tracking-widest">Active</div>
              </div>
              <p className="text-sm text-[#52606d] font-medium leading-relaxed">
                {usage?.message || 'Access premium exports and unlimited policy management.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 glass-card p-10 rounded-3xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-[#0058bc]/5 rounded-bl-full -mr-10 -mt-10" />
             <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#717786] mb-8">Generation Utilization</p>
             {usageError ? (
               <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-600 font-bold text-sm">{usageError}</div>
             ) : usage ? (
               <div className="flex flex-col md:flex-row md:items-center gap-12">
                 <div className="flex flex-col">
                   <span className="text-6xl font-bold text-[#001a41] tabular-nums">{usage.used}</span>
                   <span className="text-xs font-bold text-[#717786] uppercase tracking-widest mt-1">Processed</span>
                 </div>
                 
                 <div className="flex-1 w-full h-px md:w-px md:h-16 bg-[#c1c6d7]/30" />
                 
                 <div className="flex-1">
                    <div className="flex justify-between items-end mb-3">
                       <span className="text-sm font-bold text-[#001a41]">Monthly Allowance</span>
                       <span className="text-sm font-bold text-[#0058bc]">{usage.remaining === null ? 'Unlimited' : `${usage.remaining} Left`}</span>
                    </div>
                    <div className="w-full h-3 bg-[#f1f4f9] rounded-full overflow-hidden border border-[#c1c6d7]/20">
                       <div 
                         className="h-full bg-gradient-to-r from-[#0058bc] to-[#0070eb] rounded-full transition-all duration-1000" 
                         style={{ width: usage.remaining === null ? '100%' : `${(usage.used / (usage.used + usage.remaining)) * 100}%` }}
                       />
                    </div>
                 </div>
               </div>
             ) : (
               <div className="animate-pulse flex items-center gap-4">
                 <div className="h-10 w-32 bg-[#f1f4f9] rounded-lg" />
                 <div className="h-4 w-full bg-[#f1f4f9] rounded-full" />
               </div>
             )}
          </div>
        </div>

        {/* Development Tools - Optional admin resetting */}
        <div className="mb-12 flex flex-wrap gap-4 p-4 glass-card rounded-2xl bg-white/30">
          <span className="w-full text-[10px] font-bold text-[#717786] uppercase tracking-widest px-2 mb-1">System Override (Dev)</span>
          <button onClick={() => handlePlanChange('starter')} className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#001a41] bg-white border border-[#c1c6d7]/40 hover:border-[#0058bc] transition-all">Starter Mode</button>
          <button onClick={() => handlePlanChange('pro')} className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#001a41] bg-white border border-[#c1c6d7]/40 hover:border-[#0058bc] transition-all">Pro Mode</button>
          <button onClick={() => handlePlanChange('free')} className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#717786] bg-white border border-[#c1c6d7]/40 hover:border-[#0058bc] transition-all">Reset Sync</button>
        </div>

        <div className="mb-10 flex items-center justify-between">
           <h3 className="text-2xl font-bold text-[#001a41]">Policy Manifest</h3>
           <span className="text-xs font-bold text-[#717786] uppercase tracking-widest">{policies.length} Total Records</span>
        </div>

        {isLoadingPolicies ? (
          <div className="w-full flex justify-center py-32">
             <div className="w-12 h-12 rounded-full border-[3px] border-[#c1e8ff] border-t-[#0058bc] animate-spin shadow-lg shadow-[#0058bc]/10" />
          </div>
        ) : policies.length === 0 ? (
          <div className="w-full glass-card border-dashed bg-white/20 py-32 flex flex-col items-center justify-center text-center px-10 rounded-[3rem]">
             <div className="w-24 h-24 rounded-3xl bg-[#0058bc]/5 flex items-center justify-center mb-10 shadow-inner">
                <FileText className="w-10 h-10 text-[#0058bc] opacity-40" />
             </div>
             <h3 className="text-3xl font-bold text-[#001a41] mb-4 tracking-tight">Manifest is Empty</h3>
             <p className="text-[#52606d] mb-12 max-w-sm font-medium">No encrypted legal documents found in your repository.</p>
             <Link href="/" className="btn-primary flex items-center justify-center gap-2 px-10 py-5 rounded-2xl font-bold text-lg">
               <Plus className="w-5 h-5" /> Initialize First Policy
             </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {policies.map((policy) => (
              <div key={policy.id} className="glass-card p-10 rounded-[2.5rem] hover:shadow-[0_40px_80px_-20px_rgba(0,88,188,0.12)] transition-all flex flex-col h-full group border-white/20 bg-white/60">
                <div className="flex justify-between items-start mb-8">
                  <div className="px-4 py-1.5 rounded-full bg-[#0058bc]/10 text-[10px] font-bold uppercase tracking-widest text-[#0058bc]">
                    {policy.policy_type || 'Secure Document'}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-[#717786] font-bold uppercase tracking-widest">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(policy.created_at).toLocaleDateString()}
                  </div>
                </div>
                
                <h3 className="text-2xl font-bold text-[#001a41] mb-4 tracking-tight group-hover:text-[#0058bc] transition-colors">{policy.product_name || 'System Draft'}</h3>
                
                <p className="text-[#414755] text-sm mb-10 flex-grow font-medium leading-relaxed opacity-70">
                  {policy.policy_text?.substring(0, 140) || 'Loading policy encrypted summary...'}...
                </p>
                
                <div className="flex items-center gap-4 pt-8 border-t border-[#c1c6d7]/30 mt-auto">
                  <button onClick={() => handleView(policy)} className="flex-1 flex items-center justify-center gap-2 bg-white border border-[#c1c6d7]/40 py-3.5 rounded-xl text-xs font-bold text-[#001a41] hover:border-[#0058bc] transition-all">
                    <Eye className="w-4 h-4" /> Review
                  </button>
                  <button onClick={() => handleDownloadPDF(policy.policy_text)} disabled={!canExportPdf(plan)} className="flex-1 btn-primary flex items-center justify-center gap-2 py-3.5 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-30 disabled:grayscale disabled:scale-100 shadow-lg">
                    <Download className="w-4 h-4" /> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

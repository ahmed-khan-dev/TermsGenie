'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Copy, Download, Lock, CheckCircle, Sparkles, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { canExportPdf, canSavePolicies } from '@/lib/entitlements';
import {
  clearGeneratedPolicy,
  CURRENT_POLICY_ID_KEY,
  hasPendingPolicy,
  readGeneratedPolicy,
  setPendingPolicyFlag,
  writeGeneratedPolicy,
} from '@/lib/generated-policy';
import Logo from '@/components/Logo';

export default function OutputPage() {
  const router = useRouter();
  const { user, loading, plan } = useAuth();
  const [policyText, setPolicyText] = useState('');
  const [productName, setProductName] = useState('');
  const [policyType, setPolicyType] = useState('');
  const [inputData, setInputData] = useState(null);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const saved = readGeneratedPolicy();

    if (!saved?.policy) {
      router.push(user ? '/dashboard' : '/');
      return;
    }

    if (user) {
      const isGuestDraft = saved.userId === 'guest';
      const isOwnedDraft = saved.userId === user.id;

      if (!isGuestDraft && !isOwnedDraft) {
        clearGeneratedPolicy();
        setPendingPolicyFlag(false);
        router.push('/dashboard');
        return;
      }

      if (isGuestDraft) {
        const pendingPolicy = hasPendingPolicy();
        if (!pendingPolicy) {
          clearGeneratedPolicy();
          router.push('/dashboard');
          return;
        }

        writeGeneratedPolicy({
          ...saved,
          userId: user.id,
          pendingSave: true,
        });
      }
    }

    setPolicyText(saved.policy);
    setProductName(saved.productName || '');
    setPolicyType(saved.policyType || '');
    setInputData(saved.inputData || null);
  }, [router, user]);

  useEffect(() => {
    const maybeSavePolicy = async () => {
      if (!user || !policyText || !canSavePolicies(plan) || isSaving) {
        return;
      }

      const saved = readGeneratedPolicy();
      const existingPolicyId = localStorage.getItem(CURRENT_POLICY_ID_KEY);
      if (existingPolicyId) {
        setPendingPolicyFlag(false);
        if (saved) {
          writeGeneratedPolicy({
            ...saved,
            pendingSave: false,
            userId: user.id,
          });
        }
        return;
      }

      if (!saved?.pendingSave && saved?.userId === user.id) {
        setPendingPolicyFlag(false);
        return;
      }

      setIsSaving(true);
      try {
        const res = await fetch('/api/policies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            policy_type: policyType || 'Generated Policy',
            product_name: productName || 'Untitled Product',
            input_data: inputData,
            policy_text: policyText,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.policy?.id) {
          localStorage.setItem(CURRENT_POLICY_ID_KEY, data.policy.id);
          writeGeneratedPolicy({
            policy: policyText,
            generatedAt: saved?.generatedAt || Date.now(),
            userId: user.id,
            productName,
            policyType,
            inputData,
            pendingSave: false,
          });
          setPendingPolicyFlag(false);
        }
      } catch (error) {
        console.error('Auto-save failed:', error);
      } finally {
        setIsSaving(false);
      }
    };

    maybeSavePolicy();
  }, [user, policyText, productName, policyType, inputData, plan, isSaving]);

  if (loading || !policyText) return (
    <div className="min-h-screen bg-[#f7f9fe] flex items-center justify-center">
       <div className="w-12 h-12 rounded-full border-4 border-[#d5e4f4] border-t-[#0058bc] animate-spin" />
    </div>
  );

  const lines = policyText.split('\n');
  const visibleText = lines.slice(0, 10).join('\n');
  const hiddenText = lines.slice(10).join('\n');
  // If the policy is very short, just define isUnlocked to see all, or show all if less than 10 lines.
  const isUnlocked = !!user || lines.length <= 10;
  const canDownloadPdf = !!user && canExportPdf(plan);
  const authNext = encodeURIComponent('/output');

  const handleCopy = () => {
    navigator.clipboard.writeText(policyText);
    toast.success('Copied to clipboard!');
  };

  const handleDownloadPDF = async () => {
    setIsPdfLoading(true);
    try {
      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          policyText: policyText,
          productName: productName,
          policyType: policyType 
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to generate PDF');
      }
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'termsgenie_policy.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF Downloaded');
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to download PDF. Please try again.');
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fe] text-[#001a41] font-manrope pb-24">
      {/* Navbar Minimal */}
      <nav className="sticky top-0 z-50 w-full glass-nav flex justify-center">
        <div className="max-w-[1100px] w-full px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group text-[#717786] hover:text-[#0058bc] transition-all font-bold text-sm uppercase tracking-widest">
            <ChevronLeft className="w-5 h-5 transition-transform group-hover:-translate-x-2" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-4">
            <Logo className="w-14 h-14" />
            <span className="font-space-grotesk font-bold text-3xl tracking-tight text-[#001a41] hidden sm:inline">TermsGenie</span>
          </div>
        </div>
      </nav>

      <main className="max-w-[1100px] mx-auto px-6 pt-16 flex flex-col gap-12 animate-fade-in-up">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0058bc]/5 border border-[#0058bc]/10 w-fit mb-6">
              <CheckCircle className="w-4 h-4 text-[#0058bc]" />
              <span className="text-[10px] font-bold text-[#0058bc] uppercase tracking-[0.2em]">Policy Generated</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-[#001a41] tracking-tight mb-4">Your Legal Policy</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[#717786] uppercase tracking-widest">
               <span className="px-3 py-1 rounded-lg bg-[#f1f4f9] border border-[#c1c6d7]/30">{policyType || 'Legal Policy'}</span>
               <span className="w-1.5 h-1.5 rounded-full bg-[#c1c6d7]" />
               <span className="text-[#001a41]">{productName || 'Untitled Policy'}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button onClick={handleCopy} disabled={!isUnlocked} className="flex-1 md:flex-none flex items-center justify-center gap-3 bg-white border border-[#c1c6d7]/40 px-8 py-4.5 rounded-2xl font-bold text-[#001a41] hover:border-[#0058bc] hover:shadow-lg transition-all disabled:opacity-30">
              <Copy className="w-5 h-5" /> <span className="hidden sm:inline">Copy Text</span>
            </button>
            <button onClick={handleDownloadPDF} disabled={!canDownloadPdf || isPdfLoading} className="flex-1 md:flex-none btn-primary flex items-center justify-center gap-3 px-8 py-4.5 rounded-2xl font-bold text-lg">
              {isPdfLoading ? <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" /> : <Download className="w-6 h-6" />}
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        <div className="relative w-full glass-card rounded-[3rem] shadow-[0_40px_100px_-20px_rgba(0,88,188,0.1)] overflow-hidden border-white/30 bg-white/70">
          {/* Futuristic Border Accents */}
          <div className="absolute top-0 left-0 w-24 h-24 border-t-4 border-l-4 border-[#0058bc]/10 rounded-tl-[3rem]" />
          <div className="absolute top-0 right-0 w-24 h-24 border-t-4 border-r-4 border-[#0058bc]/10 rounded-tr-[3rem]" />
          <div className="absolute bottom-0 left-0 w-24 h-24 border-b-4 border-l-4 border-[#0058bc]/10 rounded-bl-[3rem]" />
          <div className="absolute bottom-0 right-0 w-24 h-24 border-b-4 border-r-4 border-[#0058bc]/10 rounded-br-[3rem]" />

          <div className="p-10 md:p-20 font-manrope whitespace-pre-wrap leading-relaxed text-[#001a41] relative z-10">
             <div className="text-lg md:text-xl font-medium">
                {visibleText}
             </div>
             
             {!isUnlocked && hiddenText && (
               <div className="relative mt-4">
                 <div className="text-[#001a41] select-none filter blur-xl opacity-20 pointer-events-none">
                   {hiddenText.slice(0, 1500)}...
                 </div>
                 
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-transparent via-white/40 to-white/90 pt-32 pb-12 backdrop-blur-[4px]">
                    <div className="glass-card p-12 rounded-[2.5rem] shadow-[0_60px_120px_-20px_rgba(0,88,188,0.2)] border-2 border-[#0058bc]/10 flex flex-col items-center text-center max-w-lg w-full bg-white/90">
                      <div className="w-20 h-20 rounded-3xl bg-[#0058bc]/5 flex items-center justify-center mb-8 shadow-inner">
                        <Lock className="w-10 h-10 text-[#0058bc]" />
                      </div>
                      <h3 className="text-3xl font-bold text-[#001a41] mb-4 tracking-tight">Full Manifest Locked</h3>
                      <p className="text-[#52606d] mb-12 font-medium leading-relaxed">Identity verification required to access the complete legal architecture. Sync your profile to unlock.</p>
                      
                      <div className="w-full grid grid-cols-1 gap-4">
                        <Link href={`/auth/register?next=${authNext}`} className="btn-primary flex items-center justify-center w-full px-8 py-5 rounded-2xl font-bold text-lg">
                          Initialize Identity
                        </Link>
                        <Link href={`/auth/login?next=${authNext}`} className="flex items-center justify-center w-full px-8 py-5 rounded-2xl font-bold text-[#001a41] bg-[#f1f4f9] border border-[#c1c6d7]/40 hover:bg-white transition-all">
                          Sync Extant Profile
                        </Link>
                      </div>
                    </div>
                 </div>
               </div>
             )}

             {isUnlocked && hiddenText && (
               <div className="mt-4 text-lg md:text-xl font-medium">
                 {hiddenText}
               </div>
             )}
          </div>
        </div>
      </main>
    </div>
  );
}

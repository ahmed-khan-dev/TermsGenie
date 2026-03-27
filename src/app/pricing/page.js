'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, CheckCircle, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Logo from '@/components/Logo';

export default function PricingPage() {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-[#f7f9fe] text-[#181c20] font-sans selection:bg-[#0058bc]/20">
      {/* Navbar Minimal */}
      <nav className="sticky top-0 z-50 w-full bg-white/60 backdrop-blur-[20px] border-b border-[#c1c6d7]/20 flex justify-center">
        <div className="max-w-7xl w-full px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-4 group">
            <Logo className="w-14 h-14" />
            <span className="font-space-grotesk font-bold text-3xl tracking-tight text-[#001a41]">TermsGenie</span>
          </Link>
          <div className="flex items-center gap-4">
            {user ? (
               <Link href="/dashboard" className="font-medium text-[#414755] hover:text-[#0058bc] transition-colors px-4 py-2 bg-[#f1f4f9] rounded-xl border border-[#c1c6d7]/30">
                 Dashboard
               </Link>
            ) : (
               <Link href="/auth/login" className="font-medium text-[#414755] hover:text-[#0058bc] transition-colors px-4 py-2">
                 Login
               </Link>
            )}
          </div>
        </div>
      </nav>

      <main className="flex flex-col items-center pb-24">
        {/* Header */}
        <div className="w-full text-center py-20 px-6 max-w-3xl relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#c1e8ff] rounded-full blur-[120px] opacity-50 -z-10 mix-blend-multiply" />
          <h1 className="font-syne text-4xl md:text-6xl font-bold text-[#181c20] mb-6">Transparent pricing,<br />no legal jargon.</h1>
          <p className="text-xl text-[#52606d]">Choose a plan that fits your startup&apos;s stage. Upgrade or downgrade at any time.</p>
        </div>

        {/* Pricing Cards */}
        <section className="w-full max-w-7xl px-6 grid grid-cols-1 md:grid-cols-3 gap-8 items-center mb-32 z-10">
            {/* Free Tier */}
            <div className="bg-white/80 backdrop-blur-xl p-10 rounded-3xl border border-[#c1c6d7]/40 shadow-[0_20px_40px_-10px_rgba(0,88,188,0.04)] flex flex-col items-center">
               <h3 className="font-syne text-xl font-bold text-[#414755] mb-2 uppercase tracking-wide">Free</h3>
               <div className="flex items-baseline gap-1 mb-2">
                 <span className="text-5xl font-syne font-bold text-[#181c20]">$0</span>
               </div>
               <p className="text-[#52606d] text-center mb-8 h-12">Perfect for side projects and evaluating the platform.</p>
               <ul className="w-full space-y-4 mb-8 flex-grow">
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">1 Policy Generation</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">Watermarked output</span></li>
                 <li className="flex items-center gap-3"><div className="w-5 h-5 flex-shrink-0" /> <span className="text-[#717786] line-through">PDF Export</span></li>
               </ul>
               <Link href="/auth/register" className="w-full py-4 rounded-xl font-bold text-[#0058bc] bg-transparent border border-[#0058bc]/30 hover:bg-[#d8e2ff]/50 transition-colors text-center">Get Started Free</Link>
            </div>

            {/* Starter Tier */}
            <div className="bg-white p-12 rounded-[2.5rem] border-2 border-[#0058bc] shadow-[0_30px_60px_-15px_rgba(0,88,188,0.2)] relative transform md:-translate-y-4 flex flex-col items-center">
               <div className="absolute top-0 -translate-y-1/2 bg-gradient-to-r from-[#0058bc] to-[#007ea5] text-white px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider shadow-sm">Most Popular</div>
               <h3 className="font-syne text-2xl font-bold text-[#0058bc] mb-2 uppercase tracking-wide">Starter</h3>
               <div className="flex items-baseline gap-1 mb-2">
                 <span className="text-6xl font-syne font-bold text-[#181c20]">$9</span>
                 <span className="text-[#52606d] font-medium">/mo</span>
               </div>
               <p className="text-[#52606d] text-center mb-8 h-12">Ideal for indie hackers and early stage startups.</p>
               <ul className="w-full space-y-4 mb-8 flex-grow">
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#007ea5] flex-shrink-0"/> <span className="text-[#181c20] font-medium">10 Policies / month</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#007ea5] flex-shrink-0"/> <span className="text-[#181c20] font-medium">No watermarks</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#007ea5] flex-shrink-0"/> <span className="text-[#181c20] font-medium">PDF & Text Exports</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#007ea5] flex-shrink-0"/> <span className="text-[#181c20] font-medium">Save to Dashboard</span></li>
               </ul>
               <Link href="/auth/register?plan=starter" className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-br from-[#0058bc] to-[#0070eb] shadow-[0_10px_20px_-5px_rgba(0,88,188,0.3)] hover:shadow-[0_15px_30px_-5px_rgba(0,88,188,0.4)] transition-all text-center">Subscribe Starter</Link>
            </div>

            {/* Pro Tier */}
            <div className="bg-white/80 backdrop-blur-xl p-10 rounded-3xl border border-[#c1c6d7]/40 shadow-[0_20px_40px_-10px_rgba(0,88,188,0.04)] flex flex-col items-center">
               <h3 className="font-syne text-xl font-bold text-[#414755] mb-2 uppercase tracking-wide">Pro</h3>
               <div className="flex items-baseline gap-1 mb-2">
                 <span className="text-5xl font-syne font-bold text-[#181c20]">$19</span>
                 <span className="text-[#52606d] font-medium">/mo</span>
               </div>
               <p className="text-[#52606d] text-center mb-8 h-12">For agencies, dev shops, and serial entrepreneurs.</p>
               <ul className="w-full space-y-4 mb-8 flex-grow">
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">Unlimited Policies</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">No watermarks</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">Bulk Generation API</span></li>
                 <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[#006384] flex-shrink-0"/> <span className="text-[#414755]">Priority Support</span></li>
               </ul>
               <Link href="/auth/register?plan=pro" className="w-full py-4 rounded-xl font-bold text-[#0058bc] bg-[#d8e2ff]/40 hover:bg-[#d8e2ff] transition-colors text-center">Get Pro</Link>
            </div>
        </section>

        {/* FAQs */}
        <section className="w-full max-w-3xl px-6">
           <div className="text-center mb-12">
             <h2 className="font-syne text-3xl font-bold text-[#181c20]">Frequently Asked Questions</h2>
           </div>
           
           <div className="space-y-4">
             <div className="bg-white rounded-2xl p-6 border border-[#c1c6d7]/30 shadow-sm">
                <h4 className="font-bold text-[#181c20] text-lg mb-2">Are these policies legally binding?</h4>
                <p className="text-[#52606d]">TermsGenie generates policies based on established legal precedents and standard terms, which are widely accepted. However, they are not a substitute for professional legal counsel, especially for high-risk applications.</p>
             </div>
             <div className="bg-white rounded-2xl p-6 border border-[#c1c6d7]/30 shadow-sm">
                <h4 className="font-bold text-[#181c20] text-lg mb-2">Can I cancel my subscription?</h4>
                <p className="text-[#52606d]">Yes! You can cancel, upgrade, or downgrade your plan at any time straight from your dashboard. There are no long-term contracts.</p>
             </div>
             <div className="bg-white rounded-2xl p-6 border border-[#c1c6d7]/30 shadow-sm">
                <h4 className="font-bold text-[#181c20] text-lg mb-2">What happens when I hit my policy limit?</h4>
                <p className="text-[#52606d]">On the Starter plan, if you hit your 10-policy limit, you won&apos;t be able to generate new ones until the next billing cycle unless you upgrade to Pro. You will still have full access to your existing policies.</p>
             </div>
           </div>
        </section>
      </main>
    </div>
  );
}

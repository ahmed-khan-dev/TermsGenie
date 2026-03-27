'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileText, Download, ShieldCheck, Zap, Lock, CreditCard, Sparkles, ChevronDown, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { canSavePolicies } from '@/lib/entitlements';
import Logo from '@/components/Logo';
import {
  ANON_GENERATION_KEY,
  CURRENT_POLICY_ID_KEY,
  setPendingPolicyFlag,
  writeGeneratedPolicy,
} from '@/lib/generated-policy';

export default function LandingPage() {
  const router = useRouter();
  const { user, plan } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    productType: 'Website',
    collectsUserData: false,
    handlesPayments: false,
    country: '',
    contactEmail: '',
    companyName: '',
    policyType: 'Terms of Service',
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!user && localStorage.getItem(ANON_GENERATION_KEY) === 'true') {
      toast.error('Free access includes one preview generation. Create an account or upgrade to continue.');
      return;
    }

    setLoading(true);
    setPendingPolicyFlag(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'API Request Failed');
      }
      
      const data = await res.json();
      const generatedPolicy = data.policy || data.output || 'Generated Policy Text';

      writeGeneratedPolicy({
        policy: generatedPolicy,
        generatedAt: Date.now(),
        userId: user?.id || 'guest',
        productName: formData.productName,
        policyType: formData.policyType,
        inputData: formData,
        pendingSave: !user,
      });
      localStorage.removeItem(CURRENT_POLICY_ID_KEY);

      if (!user) {
        localStorage.setItem(ANON_GENERATION_KEY, 'true');
      }

      if (user && canSavePolicies(plan)) {
        const saveRes = await fetch('/api/policies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            policy_type: formData.policyType,
            product_name: formData.productName,
            input_data: formData,
            policy_text: generatedPolicy,
          }),
        });

        const saveData = await saveRes.json().catch(() => ({}));

        if (saveRes.ok && saveData.policy?.id) {
          localStorage.setItem(CURRENT_POLICY_ID_KEY, saveData.policy.id);
          writeGeneratedPolicy({
            policy: generatedPolicy,
            generatedAt: Date.now(),
            userId: user.id,
            productName: formData.productName,
            policyType: formData.policyType,
            inputData: formData,
            pendingSave: false,
          });
        } else {
          toast.error(saveData.error || 'Policy generated, but saving failed.');
        }
      }

      router.push('/output');
    } catch (error) {
      console.error(error);
      if (error.message === 'Upgrade to Starter for more policies') {
        toast.error(error.message);
      } else {
        toast.error(error.message || 'Failed to generate policy. Please try again.');
      }
      setPendingPolicyFlag(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fe] text-[#181c20] font-sans selection:bg-[#0058bc]/20">
      
      {/* Navbar - Glassmorphism */}
      <nav className="sticky top-0 z-50 w-full glass-nav flex justify-center">
        <div className="max-w-7xl w-full px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4 group">
            <Logo className="w-16 h-16 transition-transform group-hover:scale-110" />
            <span className="font-space-grotesk font-bold text-3xl tracking-tight text-[#001a41]">TermsGenie</span>
          </div>
          <div className="hidden md:flex items-center gap-8 font-medium text-[#414755]">
            <a href="#features" className="hover:text-[#0058bc] transition-colors">Features</a>
            <a href="#pricing" className="hover:text-[#0058bc] transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Link href="/dashboard" className="font-medium text-[#414755] hover:text-[#0058bc] bg-white/40 backdrop-blur-md border border-[#c1c6d7]/30 transition-colors px-6 py-2.5 rounded-full shadow-sm">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="font-medium text-[#414755] hover:text-[#0058bc] transition-colors px-4 py-2">
                  Login
                </Link>
                <Link href="/auth/register" className="btn-primary font-bold px-7 py-3 rounded-full">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="flex flex-col items-center overflow-x-hidden">
        
        {/* Hero Section */}
        <section className="relative w-full max-w-7xl px-6 pt-24 pb-16 md:pt-32 md:pb-32 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Background Ambient Glows */}
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#c1e8ff]/30 rounded-full blur-[120px] -z-10 animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-[#0058bc]/10 rounded-full blur-[100px] -z-10" />
          
          <div className="flex flex-col gap-8 max-w-2xl z-10">
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-[#c1e8ff]/30 border border-[#0058bc]/10 w-fit">
              <Logo className="w-6 h-6" />
              <span className="text-sm font-bold text-[#0058bc] uppercase tracking-[0.1em]">AI-Powered Legal Tech</span>
            </div>
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold leading-[0.95] text-[#001a41]">
              Generate Legal <br /> Policies in <span className="text-gradient">Seconds</span>
            </h1>
            <p className="text-xl md:text-2xl text-[#414755] leading-relaxed max-w-xl font-medium">
              Protect your startup instantly with attorney-grade, customized legal documents generated by advanced AI. 
            </p>
            <div className="pt-6 flex flex-wrap gap-5">
              <a href="#generate" className="btn-primary text-xl font-bold px-10 py-5 rounded-2xl">
                Generate Policy Free
              </a>
              <a href="#features" className="flex items-center gap-2 px-8 py-5 rounded-2xl bg-white border border-[#c1c6d7]/30 font-bold text-[#414755] hover:bg-[#f7f9fe] transition-all">
                Learn More
              </a>
            </div>
          </div>

          {/* Hero Mascot & Floating Cards */}
          <div className="relative w-full aspect-square flex items-center justify-center">
            {/* The Genie Image */}
            <div className="relative z-20 w-full max-w-lg animate-float">
              <div className="soft-mask">
                <img 
                  src="/genie-hero.png" 
                  alt="TermsGenie Mascot" 
                  className="w-full h-auto drop-shadow-[0_30px_60px_rgba(0,88,188,0.2)]"
                />
              </div>
            </div>

            {/* Floating Glass Cards */}
            <div className="absolute top-[10%] left-0 z-30 glass-card p-4 rounded-2xl animate-float-delayed flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#0058bc]/10 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-[#0058bc]" />
              </div>
              <span className="font-bold text-sm text-[#001a41]">Terms of Service</span>
            </div>

            <div className="absolute bottom-[15%] right-0 z-30 glass-card p-4 rounded-2xl animate-float flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#007ea5]/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#007ea5]" />
              </div>
              <span className="font-bold text-sm text-[#001a41]">Privacy Policy</span>
            </div>

            <div className="absolute top-[20%] right-[10%] z-10 glass-card p-4 rounded-full animate-float-slow backdrop-blur-3xl">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-bold text-[#001a41] uppercase tracking-wider">AI Generated</span>
              </div>
            </div>

            <div className="absolute bottom-[25%] left-[5%] z-30 glass-card p-4 rounded-2xl animate-float flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#0058bc] flex items-center justify-center">
                <Download className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-sm text-[#001a41]">PDF Export</span>
            </div>

            {/* Ambient Lighting Orbs */}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#d8e2ff] to-transparent rounded-full opacity-40 blur-[100px] -z-10" />
          </div>
        </section>

        {/* Input Form Section */}
        <section id="generate" className="w-full bg-[#f1f4f9] py-24 flex justify-center px-6 relative overflow-hidden">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#c1e8ff] rounded-full blur-[120px] opacity-40 mix-blend-multiply" />
          
          <div className="w-full max-w-4xl relative z-10">
             <div className="text-center mb-12">
               <h2 className="font-syne text-3xl md:text-5xl font-bold text-[#181c20] mb-4">Craft Your Document</h2>
               <p className="text-lg text-[#52606d]">Fill in the details below to generate a tailored policy.</p>
             </div>

             <div className="bg-white/80 backdrop-blur-[24px] rounded-[2rem] p-8 md:p-12 shadow-[0_20px_40px_-10px_rgba(0,88,188,0.08)] border border-[#c1c6d7]/30">
                <form onSubmit={handleGenerate} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Product Name</label>
                       <input required type="text" name="productName" value={formData.productName} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all" placeholder="e.g. TermsGenie" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Company Name</label>
                       <input required type="text" name="companyName" value={formData.companyName} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all" placeholder="e.g. TermsGenie Inc." />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Product Description</label>
                       <textarea required name="productDescription" value={formData.productDescription} onChange={handleChange} rows="3" className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all resize-none" placeholder="Describe what your product does..." />
                    </div>
                    
                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Policy Type</label>
                       <div className="relative">
                         <select required name="policyType" value={formData.policyType} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 appearance-none focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all">
                           <option value="Terms of Service">Terms of Service</option>
                           <option value="Privacy Policy">Privacy Policy</option>
                           <option value="Cookie Policy">Cookie Policy</option>
                           <option value="Refund Policy">Refund Policy</option>
                           <option value="Disclaimer">Disclaimer</option>
                           <option value="EULA">EULA</option>
                         </select>
                         <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#717786] pointer-events-none" />
                       </div>
                    </div>

                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Product Type</label>
                       <div className="relative">
                         <select required name="productType" value={formData.productType} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 appearance-none focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all">
                           <option value="Website">Website</option>
                           <option value="Mobile App">Mobile App</option>
                           <option value="SaaS">SaaS</option>
                           <option value="E-commerce">E-commerce</option>
                         </select>
                         <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#717786] pointer-events-none" />
                       </div>
                    </div>

                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Country of Operation</label>
                       <input required type="text" name="country" value={formData.country} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all" placeholder="e.g. United States" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-[#181c20] uppercase tracking-wider">Contact Email</label>
                       <input required type="email" name="contactEmail" value={formData.contactEmail} onChange={handleChange} className="w-full bg-[#f7f9fe] border border-[#c1c6d7]/40 rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#0058bc] focus:ring-4 focus:ring-[#d8e2ff] transition-all" placeholder="legal@yourdomain.com" />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-6 p-6 rounded-2xl bg-[#f7f9fe] border border-[#c1c6d7]/30">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center justify-center">
                        <input type="checkbox" name="collectsUserData" checked={formData.collectsUserData} onChange={handleChange} className="w-5 h-5 appearance-none border-2 border-[#c1c6d7] rounded focus:outline-none focus:ring-4 focus:ring-[#d8e2ff] checked:bg-[#0058bc] checked:border-[#0058bc] transition-all" />
                        <CheckCircle className="absolute w-3.5 h-3.5 text-white opacity-0 pointer-events-none peer-checked:opacity-100 scale-50 transition-all group-has-[:checked]:scale-100 group-has-[:checked]:opacity-100" />
                      </div>
                      <span className="text-[#414755] font-medium select-none group-hover:text-[#181c20] transition-colors">Collects User Data (<span className="text-sm opacity-80">e.g. Analytics, Accounts</span>)</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center justify-center">
                        <input type="checkbox" name="handlesPayments" checked={formData.handlesPayments} onChange={handleChange} className="w-5 h-5 appearance-none border-2 border-[#c1c6d7] rounded focus:outline-none focus:ring-4 focus:ring-[#d8e2ff] checked:bg-[#0058bc] checked:border-[#0058bc] transition-all" />
                        <CheckCircle className="absolute w-3.5 h-3.5 text-white opacity-0 pointer-events-none peer-checked:opacity-100 scale-50 transition-all group-has-[:checked]:scale-100 group-has-[:checked]:opacity-100" />
                      </div>
                      <span className="text-[#414755] font-medium select-none group-hover:text-[#181c20] transition-colors">Handles Payments (<span className="text-sm opacity-80">e.g. Stripe, PayPal</span>)</span>
                    </label>
                  </div>

                  <button disabled={loading} type="submit" className="w-full flex items-center justify-center gap-3 text-lg font-syne font-bold text-white bg-gradient-to-br from-[#0058bc] to-[#0070eb] px-8 py-5 rounded-2xl shadow-[0_15px_30px_-10px_rgba(0,88,188,0.4)] hover:shadow-[0_20px_40px_-10px_rgba(0,88,188,0.5)] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                    {loading ? (
                      <span className="flex items-center gap-2">
                         <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                         </svg>
                         Generating Policy...
                      </span>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" /> Generate Policy
                      </>
                    )}
                  </button>
                </form>
             </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full max-w-7xl px-6 py-32 z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-6xl font-bold text-[#001a41] mb-6 tracking-tight">Why TermsGenie?</h2>
            <p className="text-xl text-[#52606d] max-w-2xl mx-auto font-medium">Skip the lawyer fees and save weeks of time with our lightning-fast, highly accurate policy generation.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
             {/* Feature 1 */}
             <div className="glass-card p-12 rounded-[2.5rem] hover:shadow-[0_45px_100px_-20px_rgba(0,88,188,0.15)] transition-all group border-0">
                <div className="w-20 h-20 rounded-2xl bg-[#0058bc]/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-[#0058bc]/20 transition-all duration-500">
                  <Zap className="w-10 h-10 text-[#0058bc]" />
                </div>
                <h3 className="text-2xl font-bold text-[#001a41] mb-4">AI-First Foundation</h3>
                <p className="text-[#414755] leading-relaxed font-medium">Leverages specialized legal models to analyze your specific industry requirements and app logic instantly.</p>
             </div>
             {/* Feature 2 */}
             <div className="glass-card p-12 rounded-[2.5rem] hover:shadow-[0_45px_100px_-20px_rgba(0,88,188,0.15)] transition-all group border-0">
                <div className="w-20 h-20 rounded-2xl bg-[#007ea5]/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-[#007ea5]/20 transition-all duration-500">
                  <Download className="w-10 h-10 text-[#007ea5]" />
                </div>
                <h3 className="text-2xl font-bold text-[#001a41] mb-4">Instant Export</h3>
                <p className="text-[#414755] leading-relaxed font-medium">Preview what you've generated, then export to professional PDF or copy-paste directly into your app.</p>
             </div>
             {/* Feature 3 */}
             <div className="glass-card p-12 rounded-[2.5rem] hover:shadow-[0_45px_100px_-20px_rgba(0,88,188,0.15)] transition-all group border-0">
                <div className="w-20 h-20 rounded-2xl bg-[#0058bc]/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-[#0058bc]/20 transition-all duration-500">
                  <ShieldCheck className="w-10 h-10 text-[#0058bc]" />
                </div>
                <h3 className="text-2xl font-bold text-[#001a41] mb-4">Rock-Solid Compliance</h3>
                <p className="text-[#414755] leading-relaxed font-medium">GDPR, CCPA, and CalOPPA standards are natively integrated into every document we generate.</p>
             </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="w-full bg-[#f1f4f9]/50 py-32 flex justify-center px-6 relative">
           <div className="absolute top-0 left-0 w-full h-20 bg-gradient-to-b from-[#f7f9fe] to-transparent" />
           <div className="w-full max-w-7xl">
             <div className="text-center mb-20">
               <h2 className="text-4xl md:text-6xl font-bold text-[#001a41] mb-6 tracking-tight">Choose Your Guard</h2>
               <p className="text-xl text-[#52606d] max-w-xl mx-auto font-medium">Professional legal protection for every stage of your startup journey.</p>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-stretch">
                  {/* Tier 1 */}
                  <div className="glass-card p-12 rounded-[2.5rem] flex flex-col items-center border-0">
                    <h3 className="text-lg font-bold text-[#717786] mb-2 uppercase tracking-widest">Free</h3>
                    <div className="flex items-baseline gap-1 mb-10">
                      <span className="text-5xl font-bold text-[#001a41]">$0</span>
                    </div>
                    <ul className="w-full space-y-5 mb-12">
                      <li className="flex items-center gap-3 text-[#414755] font-medium"><CheckCircle className="w-5 h-5 text-[#0058bc] shrink-0"/> <span>1 Policy Generation</span></li>
                      <li className="flex items-center gap-3 text-[#414755] font-medium"><CheckCircle className="w-5 h-5 text-[#0058bc] shrink-0"/> <span>Web Dashboard Access</span></li>
                    </ul>
                    <button className="w-full py-4 rounded-xl font-bold text-[#0058bc] bg-white border border-[#0058bc]/20 hover:bg-[#0058bc]/5 transition-all mt-auto">Get Started</button>
                  </div>

                  {/* Tier 2 Pro - HIGHLIGHTED */}
                  <div className="bg-[#001a41] p-16 rounded-[3rem] shadow-[0_45px_100px_-20px_rgba(0,26,65,0.3)] relative transform md:-translate-y-8 flex flex-col items-center text-white">
                    <div className="absolute top-0 -translate-y-1/2 bg-gradient-to-r from-[#0058bc] to-[#0070eb] text-white px-6 py-2 rounded-full text-sm font-bold uppercase tracking-widest shadow-xl">Most Popular</div>
                    <h3 className="text-lg font-bold text-[#c1e8ff] mb-2 uppercase tracking-widest">Starter</h3>
                    <div className="flex items-baseline gap-1 mb-10">
                      <span className="text-7xl font-bold">$9</span>
                      <span className="text-[#c1e8ff] font-medium opacity-60">/mo</span>
                    </div>
                    <ul className="w-full space-y-5 mb-12">
                      <li className="flex items-center gap-3 font-medium"><CheckCircle className="w-5 h-5 text-[#c1e8ff] shrink-0"/> <span>10 Policies / mo</span></li>
                      <li className="flex items-center gap-3 font-medium"><CheckCircle className="w-5 h-5 text-[#c1e8ff] shrink-0"/> <span>Remove Watermarks</span></li>
                      <li className="flex items-center gap-3 font-medium"><CheckCircle className="w-5 h-5 text-[#c1e8ff] shrink-0"/> <span>Professional PDF Export</span></li>
                    </ul>
                    <button className="w-full py-5 rounded-2xl font-bold text-[#001a41] bg-white shadow-xl hover:shadow-2xl transition-all hover:scale-[1.02] mt-auto">Start Today</button>
                  </div>

                  {/* Tier 3 */}
                  <div className="glass-card p-12 rounded-[2.5rem] flex flex-col items-center border-0">
                    <h3 className="text-lg font-bold text-[#717786] mb-2 uppercase tracking-widest">Enterprise</h3>
                    <div className="flex items-baseline gap-1 mb-10">
                      <span className="text-5xl font-bold text-[#001a41]">$19</span>
                      <span className="text-[#717786] font-medium">/mo</span>
                    </div>
                    <ul className="w-full space-y-5 mb-12">
                      <li className="flex items-center gap-3 text-[#414755] font-medium"><CheckCircle className="w-5 h-5 text-[#0058bc] shrink-0"/> <span>Unlimited Policies</span></li>
                      <li className="flex items-center gap-3 text-[#414755] font-medium"><CheckCircle className="w-5 h-5 text-[#0058bc] shrink-0"/> <span>Priority AI Processing</span></li>
                    </ul>
                    <button className="w-full py-4 rounded-xl font-bold text-[#0058bc] bg-white border border-[#0058bc]/20 hover:bg-[#0058bc]/5 transition-all mt-auto">Go Enterprise</button>
                  </div>
             </div>
           </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-[#001a41] text-[#c1e8ff]/60 py-24 px-6 flex justify-center">
        <div className="max-w-7xl w-full">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-20">
             <div className="col-span-1 md:col-span-2">
                <div className="flex items-center gap-2 mb-8">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0058bc] to-[#0070eb] flex items-center justify-center text-white shadow-lg">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <span className="font-space-grotesk font-bold text-2xl text-white">TermsGenie</span>
                </div>
                <p className="max-w-sm text-lg leading-relaxed">The most intelligent way to protect your business with attorney-grade legal documents generated in seconds.</p>
             </div>
             <div>
               <h4 className="text-white font-bold mb-8 uppercase tracking-widest text-sm text-[#0058bc]">Product</h4>
               <ul className="space-y-4 font-medium">
                 <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                 <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
                 <li><a href="#" className="hover:text-white transition-colors">Case Studies</a></li>
               </ul>
             </div>
             <div>
               <h4 className="text-white font-bold mb-8 uppercase tracking-widest text-sm text-[#0058bc]">Company</h4>
               <ul className="space-y-4 font-medium">
                 <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                 <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                 <li><a href="#" className="hover:text-white transition-colors">Support</a></li>
               </ul>
             </div>
          </div>
          <div className="pt-12 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-6">
              <p className="text-sm">&copy; {new Date().getFullYear()} TermsGenie. Crafting clarity through AI.</p>
              <div className="flex items-center gap-8">
                 <a href="#" className="hover:text-white transition-colors text-sm">Twitter</a>
                 <a href="#" className="hover:text-white transition-colors text-sm">LinkedIn</a>
                 <a href="#" className="hover:text-white transition-colors text-sm">GitHub</a>
              </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

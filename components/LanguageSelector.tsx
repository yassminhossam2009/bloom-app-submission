import React from 'react';
import { Sparkles, Globe, ArrowRight, ArrowLeft } from 'lucide-react';
import { AppLanguage } from '../types';

interface LanguageSelectorProps {
  onSelect: (lang: AppLanguage) => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ onSelect }) => {
  return (
    <div
      dir="ltr"
      className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#fdfaf6] relative overflow-hidden"
    >
      {/* Subtle ambient background glows matching Bloom's pastel aesthetic */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-rose-200/40 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-violet-200/40 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-emerald-100/40 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-3xl z-10 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-500">
        {/* Brand Badge */}
        <div className="w-20 h-20 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-[2rem] flex items-center justify-center shadow-xl shadow-violet-200 mb-7">
          <Sparkles className="h-10 w-10 text-white" />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-sm text-xs font-bold text-slate-500 mb-6">
          <Globe className="w-3.5 h-3.5 text-violet-500" />
          <span>Bloom Opportunities • فرص بلوم</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-3 leading-tight">
          Choose your language
        </h1>
        <h2
          dir="rtl"
          className="text-3xl sm:text-5xl font-black text-violet-600 tracking-tight mb-5 leading-tight"
          style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
        >
          اختر لغتك المفضّلة
        </h2>

        <p className="text-slate-500 font-medium text-sm sm:text-base max-w-xl mb-10 leading-relaxed">
          Select English or Arabic to customize the entire app experience, including all opportunities and guides.
          <span
            dir="rtl"
            className="block mt-1.5 text-slate-500"
            style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
          >
            اختر الإنجليزية أو العربية لتحويل التطبيق بالكامل بما في ذلك جميع الفرص والأدلة.
          </span>
        </p>

        {/* Two Large Language Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 w-full max-w-2xl">
          {/* English Option */}
          <button
            type="button"
            onClick={() => onSelect('en')}
            dir="ltr"
            className="group relative bg-white hover:bg-violet-50/40 border-2 border-slate-200/80 hover:border-violet-400 rounded-[2.25rem] p-8 text-left shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <span className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center font-black text-lg">
                  EN
                </span>
                <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 group-hover:text-violet-600 transition-colors">
                  Left to Right
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
                English
              </h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Continue in English with opportunities, guides, and recommendations in English.
              </p>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm font-black text-violet-600 group-hover:translate-x-1 transition-transform">
              <span>Continue in English</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          {/* Arabic Option */}
          <button
            type="button"
            onClick={() => onSelect('ar')}
            dir="rtl"
            style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
            className="group relative bg-white hover:bg-emerald-50/40 border-2 border-slate-200/80 hover:border-emerald-400 rounded-[2.25rem] p-8 text-right shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center font-black text-lg">
                  ع
                </span>
                <span className="text-[11px] font-black text-slate-400 group-hover:text-emerald-600 transition-colors">
                  من اليمين إلى اليسار
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
                العربية
              </h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                تابع باللغة العربية مع تحويل التطبيق بالكامل وجميع الفرص والأدلة إلى العربية.
              </p>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm font-black text-emerald-600 group-hover:-translate-x-1 transition-transform">
              <span>المتابعة بالعربية</span>
              <ArrowLeft className="w-4 h-4" />
            </div>
          </button>
        </div>

        <p className="mt-8 text-xs font-semibold text-slate-400">
          You can switch languages anytime from the top bar or your Profile.
          <span
            dir="rtl"
            className="block mt-1"
            style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
          >
            يمكنك تغيير اللغة في أي وقت من الشريط العلوي أو من ملفك الشخصي.
          </span>
        </p>
      </div>
    </div>
  );
};

export default LanguageSelector;

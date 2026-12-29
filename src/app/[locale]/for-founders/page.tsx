import React from 'react';
import { alternatesFor } from '@/lib/seo';
import { Metadata } from 'next';
import { Link } from '@/i18n/routing';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { COPY } from '@/content/copy';
import { ArrowLeft, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  alternates: alternatesFor('/for-founders'),
  title: 'For Founders | Vizag Startup Map',
  description: COPY.forFounders.subtitle,
};

export default function ForFoundersPage() {
  const contactEmail = process.env.CONTACT_EMAIL || null;

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative py-10 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full">
        <Strips animate={false} />

        <div className="relative z-10 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#3A0F34]/75 hover:text-[#3A0F34]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to map</span>
          </Link>

          <div className="bg-white/85 rounded-2xl border border-[#3A0F34]/15 shadow-sm p-6 sm:p-10 space-y-8">
            <div className="border-b border-[#3A0F34]/10 pb-5">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34] bg-[#DDE3E8] px-3 py-1 rounded-full mb-3 border border-[#3A0F34]/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{COPY.forFounders.eyebrow}</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#3A0F34] tracking-tight">
                {COPY.forFounders.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#3A0F34]/80 mt-2 leading-relaxed">
                {COPY.forFounders.subtitle}
              </p>
            </div>

            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#3A0F34]">
                {COPY.forFounders.howItWorksTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {COPY.forFounders.steps.map((s) => (
                  <div
                    key={s.title}
                    className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/45 p-4 space-y-1.5"
                  >
                    <h3 className="text-xs font-black text-[#3A0F34]">{s.title}</h3>
                    <p className="text-xs text-[#3A0F34]/80 leading-relaxed">{s.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#3A0F34] flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                <span>{COPY.forFounders.faqTitle}</span>
              </h2>
              <div className="divide-y divide-[#3A0F34]/10">
                {COPY.forFounders.faqs.map((item) => (
                  <div key={item.q} className="py-3.5 space-y-1">
                    <h3 className="text-xs sm:text-sm font-bold text-[#3A0F34]">{item.q}</h3>
                    <p className="text-xs text-[#3A0F34]/80 leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#3A0F34]/10">
              <Link
                href="/add-startup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#EAAA00] px-5 py-2.5 text-xs font-black text-[#3A0F34]"
              >
                <span>Add your startup</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-xs font-bold text-[#3A0F34] underline"
                >
                  Questions? {contactEmail}
                </a>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

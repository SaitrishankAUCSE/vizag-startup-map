import React from 'react';
import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft, ShieldAlert, Lock } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';

export const metadata: Metadata = {
  title: 'Privacy Policy | Vizag Startup Map',
  description:
    'Privacy Policy and data protection practices for visitors, founders, and subscribers of Vizag Startup Map.',
};

export default async function PrivacyPage() {
  const tLegal = await getTranslations('legal');
  const tCommon = await getTranslations('common');
  const contactEmail = process.env.CONTACT_EMAIL || null;
  const analyticsProvider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER || 'none';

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
            <span>{tCommon('backToMap')}</span>
          </Link>

          {/* Draft Legal Notice */}
          <div className="p-4 bg-[#EAAA00]/25 border border-[#3A0F34]/20 rounded-xl text-[#3A0F34] text-xs flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-[#3A0F34] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{tLegal('draftNotice')}</span>{' '}
              This policy summarizes our DPDP-aligned data practices for Vizag Startup Map.
            </div>
          </div>

          <div className="bg-white/80 rounded-2xl border border-[#3A0F34]/15 shadow-sm p-6 sm:p-10 space-y-6">
            <div className="border-b border-[#3A0F34]/10 pb-5">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34] bg-[#DDE3E8] px-3 py-1 rounded-full w-fit mb-3 border border-[#3A0F34]/20">
                <Lock className="w-3.5 h-3.5" />
                <span>Data Protection</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#3A0F34] tracking-tight">
                {tLegal('privacyTitle')}
              </h1>
              <p className="text-xs text-[#3A0F34]/65 mt-1">
                Visakhapatnam, Andhra Pradesh, India ·{' '}
                <Link href="/data-and-trust" className="underline font-semibold hover:text-[#3A0F34]">
                  Data &amp; Trust Policy
                </Link>
              </p>
            </div>

            <section className="space-y-2.5 text-xs sm:text-sm text-[#3A0F34]/85 leading-relaxed">
              <h2 className="font-display text-base font-bold text-[#3A0F34]">
                1. Information We Collect
              </h2>
              <ul className="list-disc list-inside space-y-1.5 ml-1">
                <li>
                  <strong>Public directory &amp; event data:</strong> Organization name, website, office address, coordinates, sector, stage, verified open roles, and approved community event details.
                </li>
                <li>
                  <strong>Private registration &amp; verification data:</strong> CIN, LLPIN, GSTIN, founder contact emails, and admin audit logs are stored in private server-only collections (such as <code>company_private</code>). Registration numbers are never published publicly unless you explicitly opt in to display your CIN, and are never included in public API responses.
                </li>
                <li>
                  <strong>Deletion &amp; corrections:</strong> You can request correction or permanent removal of your listing and private verification records at any time via{' '}
                  {contactEmail ? (
                    <a href={`mailto:${contactEmail}`} className="underline font-semibold">
                      {contactEmail}
                    </a>
                  ) : (
                    'our contact email configured by the site administrator'
                  )}
                  .
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 text-xs sm:text-sm text-[#3A0F34]/85 leading-relaxed">
              <h2 className="font-display text-base font-bold text-[#3A0F34]">
                2. Location Use (&ldquo;Startups Near Me&rdquo;)
              </h2>
              <p>
                Your browser location is requested <strong>only</strong> when you explicitly click the &ldquo;Near me&rdquo; action. Coordinates are used purely in-memory on your device to sort distances and are <strong>never</strong> stored or transmitted to our servers.
              </p>
            </section>

            <section className="space-y-2.5 text-xs sm:text-sm text-[#3A0F34]/85 leading-relaxed">
              <h2 className="font-display text-base font-bold text-[#3A0F34]">
                3. Analytics &amp; Cookies
              </h2>
              <p>
                We do not use advertising trackers or third-party tracking cookies. Current analytics setting:{' '}
                <strong>{analyticsProvider === 'none' ? 'Disabled (no analytics script active)' : analyticsProvider}</strong>.
              </p>
            </section>

            <section className="space-y-2.5 text-xs sm:text-sm text-[#3A0F34]/85 leading-relaxed">
              <h2 className="font-display text-base font-bold text-[#3A0F34]">
                4. Open Data Downloads
              </h2>
              <p>
                Our public Open Data exports include only verified, non-personal organizational attributes (name, sector, stage, area, website, coordinates, verification date). Personal emails, phone numbers, unverified leads, and private founder notes are strictly excluded.
              </p>
            </section>

            <section className="space-y-2.5 text-xs sm:text-sm text-[#3A0F34]/85 leading-relaxed">
              <h2 className="font-display text-base font-bold text-[#3A0F34]">
                5. Your Rights &amp; Data Deletion
              </h2>
              <p>
                You can request correction or permanent removal of your organization or newsletter email at any time (target removal within 7 days) via the{' '}
                <strong>Remove my listing</strong> button on any listing or by contacting:{' '}
                {contactEmail ? (
                  <a href={`mailto:${contactEmail}`} className="underline font-bold">
                    {contactEmail}
                  </a>
                ) : (
                  <span className="font-semibold">
                    (Contact email pending configuration via `CONTACT_EMAIL`).
                  </span>
                )}
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

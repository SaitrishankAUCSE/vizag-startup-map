import React from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { Button } from '@/components/ui/Button';
import { VizagErrorCreature } from '@/components/ui/VizagErrorCreature';
import { COPY } from '@/content/copy';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative overflow-hidden py-16 px-6 flex items-center justify-center text-center">
        <Strips animate={false} />

        <div className="relative z-10 max-w-xl mx-auto space-y-6">
          <VizagErrorCreature mood="not_found" />

          <div className="pt-2">
            <Link href="/">
              <Button variant="primary">{COPY.notFound.button}</Button>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

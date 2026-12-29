'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { CartoonButton } from '@/components/ui/cartoon-button';
import { VizagErrorCreature } from '@/components/ui/VizagErrorCreature';
import { RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled app error:', error);
  }, [error]);

  const isNetwork =
    typeof window !== 'undefined' &&
    (!navigator.onLine || /network|fetch|timeout|failed/i.test(error?.message || ''));

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative overflow-hidden py-16 px-6 flex items-center justify-center text-center">
        <Strips animate={false} />

        <div className="relative z-10 max-w-xl mx-auto space-y-6">
          <VizagErrorCreature mood={isNetwork ? 'network' : 'server'} />

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <CartoonButton
              label="Try Again"
              variant="marigold"
              size="md"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => reset()}
            />
            <CartoonButton
              label="Return to Map"
              variant="aubergine"
              size="md"
              href="/"
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}


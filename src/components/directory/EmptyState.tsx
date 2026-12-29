'use client';

import React from 'react';
import { RotateCcw, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { VizagErrorCreature } from '@/components/ui/VizagErrorCreature';

interface EmptyStateProps {
  onResetFilters: () => void;
}

export function EmptyState({ onResetFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white/85 backdrop-blur-md rounded-2xl border border-[#3A0F34]/15 my-4 shadow-sm">
      <VizagErrorCreature mood="empty" compact />

      <div className="flex items-center gap-2.5 mt-5">
        <button
          onClick={onResetFilters}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#DDE3E8] text-[#3A0F34] hover:bg-[#3A0F34]/10 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Filters</span>
        </button>
        <Link
          href="/submit"
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#3A0F34] text-[#EAAA00] hover:bg-[#250a22] transition-colors shadow-xs"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Submit your startup</span>
        </Link>
      </div>
    </div>
  );
}

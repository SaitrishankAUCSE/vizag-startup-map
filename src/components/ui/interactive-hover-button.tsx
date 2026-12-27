'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InteractiveHoverButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string;
}

const InteractiveHoverButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(({ text = 'Button', className, children, ...props }, ref) => {
  const label = text ?? (typeof children === 'string' ? children : 'Button');

  return (
    <button
      ref={ref}
      className={cn(
        'group relative inline-flex min-w-[8rem] cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[#3A0F34]/20 bg-white px-5 py-2 text-center text-xs font-bold text-[#3A0F34] shadow-xs transition-colors',
        className,
      )}
      {...props}
    >
      <span className="relative z-10 inline-block translate-x-1 transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
        {label}
      </span>
      <div className="absolute inset-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 text-[#DDE3E8] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
        <span>{label}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </div>
      <div className="absolute left-[14%] top-[42%] h-2 w-2 scale-[1] rounded-full bg-[#3A0F34] transition-all duration-300 group-hover:left-[0%] group-hover:top-[0%] group-hover:h-full group-hover:w-full group-hover:scale-[1.8] group-hover:bg-[#3A0F34]" />
    </button>
  );
});

InteractiveHoverButton.displayName = 'InteractiveHoverButton';

export { InteractiveHoverButton };

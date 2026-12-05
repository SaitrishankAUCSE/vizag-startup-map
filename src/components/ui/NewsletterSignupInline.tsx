'use client';

import React, { useState } from 'react';
import { Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { COPY } from '@/content/copy';

interface NewsletterSignupInlineProps {
  variant?: 'light' | 'dark' | 'compact';
  className?: string;
}

export function NewsletterSignupInline({
  variant = 'light',
  className = '',
}: NewsletterSignupInlineProps) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(true);
  const [websiteHp, setWebsiteHp] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          consent,
          website_hp: websiteHp,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not subscribe right now.');
      }
      setStatusMsg({ type: 'success', text: data.message || COPY.newsletter.successConfirm });
      setEmail('');
    } catch (err: unknown) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Subscription failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  const isDark = variant === 'dark';

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        isDark
          ? 'bg-white/5 border-[#DDE3E8]/20 text-[#DDE3E8]'
          : 'bg-white/80 border-[#3A0F34]/15 text-[#3A0F34]'
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="flex items-center gap-1.5 font-display font-bold text-sm sm:text-base">
            <Mail className="w-4 h-4 shrink-0" />
            <span>{COPY.newsletter.title}</span>
          </div>
          {variant !== 'compact' && (
            <p
              className={`text-xs mt-1 leading-relaxed ${
                isDark ? 'text-[#DDE3E8]/75' : 'text-[#3A0F34]/75'
              }`}
            >
              {COPY.newsletter.subtitle}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5 mt-3">
        <input
          type="text"
          value={websiteHp}
          onChange={(e) => setWebsiteHp(e.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            aria-label="Email address for Vizag Startup Weekly"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={COPY.newsletter.placeholder}
            className={`flex-1 min-h-[44px] rounded-xl px-3.5 text-xs font-medium border focus:outline-none focus:ring-2 ${
              isDark
                ? 'bg-[#DDE3E8] text-[#3A0F34] border-transparent focus:ring-[#EAAA00]'
                : 'bg-[#DDE3E8]/60 text-[#3A0F34] border-[#3A0F34]/20 focus:ring-[#3A0F34]/30'
            }`}
          />
          <button
            type="submit"
            disabled={loading || !consent}
            className={`min-h-[44px] px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
              isDark
                ? 'bg-[#EAAA00] text-[#3A0F34] hover:bg-[#DDE3E8]'
                : 'bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34]'
            }`}
          >
            {loading ? 'Sending...' : COPY.newsletter.cta}
          </button>
        </div>

        <label className="flex items-center gap-2 text-[11px] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="w-4 h-4 rounded accent-[#3A0F34]"
          />
          <span className={isDark ? 'text-[#DDE3E8]/80' : 'text-[#3A0F34]/75'}>
            {COPY.newsletter.consentText}
          </span>
        </label>

        {statusMsg && (
          <div
            role="status"
            className={`text-xs font-medium flex items-center gap-1.5 pt-1 ${
              statusMsg.type === 'success'
                ? isDark
                  ? 'text-[#EAAA00]'
                  : 'text-[#3A0F34]'
                : isDark
                ? 'text-[#EAAA00]'
                : 'text-red-700'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </form>
    </div>
  );
}

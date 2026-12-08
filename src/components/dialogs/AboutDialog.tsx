import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Copy, Check, Globe, Sparkles } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface AboutDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const PORTFOLIO_URL = 'https://venkateshcreations.github.io/portfolio/';

export const AboutDialog: React.FC<AboutDialogProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyPortfolio = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored when clipboard is unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 backdrop-blur-md bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md glass-floating animate-vc-pop rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-dialog-title"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-ui-border">
          <h3 id="about-dialog-title" className="font-semibold text-sm text-ui-text">
            About VC-Canvas Studio
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
            aria-label="Close About dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* App Identity */}
          <div className="flex items-center gap-3.5">
            <BrandLogo size={48} showWordmark={false} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-ui-text tracking-tight">
                  VC-Canvas Studio
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-ui-accent/15 text-ui-accent border border-ui-accent/30">
                  v1.0.0
                </span>
              </div>
              <p className="text-xs text-ui-muted mt-0.5">
                Offline-First Vector Design &amp; AI-Native Prototyping Suite
              </p>
            </div>
          </div>

          {/* Creator & Direction Card */}
          <div className="rounded-xl bg-ui-bg/70 border border-ui-border p-4 flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-ui-accent">
              <Sparkles className="w-3 h-3" />
              <span>Created &amp; Directed By</span>
            </div>
            <div>
              <div className="text-sm font-semibold text-ui-text">
                Venkatesh Ammireddy
              </div>
              <div className="text-xs text-ui-muted mt-0.5 leading-relaxed">
                Creative UX Director · AI-Native UX Architect · Design Director
              </div>
            </div>
          </div>

          {/* Contact & Portfolio */}
          <div className="rounded-xl bg-ui-bg/70 border border-ui-border p-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-ui-muted">
              <Globe className="w-3 h-3" />
              <span>Contact &amp; Portfolio</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-ui-accent hover:underline flex items-center gap-1.5 truncate font-medium"
                title={PORTFOLIO_URL}
              >
                <span className="truncate">{PORTFOLIO_URL}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <button
                type="button"
                onClick={handleCopyPortfolio}
                className="px-2.5 py-1 rounded-lg bg-ui-panel border border-ui-border hover:bg-ui-hover text-[11px] font-medium text-ui-text flex items-center gap-1 shrink-0 transition-colors"
                title="Copy portfolio URL"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-ui-muted" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-ui-border flex items-center justify-between">
          <span className="text-[11px] text-ui-muted">
            © {new Date().getFullYear()} Venkatesh Ammireddy
          </span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 studio-btn-primary rounded-lg text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

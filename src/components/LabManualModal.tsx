import React, { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';
import { GLOSSARY_ITEMS } from '../data/curriculum';

interface LabManualModalProps {
  open: boolean;
  onClose: () => void;
}

export const LabManualModal: React.FC<LabManualModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded border border-[#272C36] bg-[#14171D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#272C36] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-cyan-400" />
            <div>
              <div className="font-mono text-[10px] tracking-widest text-cyan-400">
                REFERENCE MANUAL · TRACK 04 PQC
              </div>
              <h2 className="text-sm font-semibold text-slate-100">
                Quantum & Post-Quantum Cryptography Field Glossary
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close manual"
            onClick={onClose}
            className="rounded border border-[#272C36] p-1 text-slate-400 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 md:grid-cols-2">
          {GLOSSARY_ITEMS.map((item) => (
            <div
              key={item.term}
              className="rounded border border-[#272C36] bg-[#0E1116] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-white">{item.term}</h3>
                <span className="rounded border border-[#272C36] bg-[#1A1E26] px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                  {item.tag}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">{item.plain}</p>
              <p className="mt-1.5 border-t border-[#272C36] pt-1.5 font-mono text-[10px] leading-relaxed text-slate-400">
                {item.technical}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

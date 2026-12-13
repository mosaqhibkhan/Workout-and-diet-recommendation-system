import { useState } from "react";
import LegalModal from "./LegalModal";

const Footer = () => {
  const [activeDoc, setActiveDoc] = useState(null);

  return (
    <>
      <footer className="mt-16 border-t border-[#D6D2C9] pt-6 pb-8">
        <div className="flex flex-col justify-between gap-4 text-xs text-[#5C5A55] sm:flex-row sm:items-center">
          <p className="leading-relaxed">
            Algorithmic workout and nutrition estimates for informational planning. Stored locally via SQLite with no personal identifiers.
          </p>

          <div className="flex shrink-0 items-center gap-5 font-mono text-[11px] uppercase tracking-[0.12em]">
            <button
              type="button"
              onClick={() => setActiveDoc("tos")}
              className="cursor-pointer border-b border-transparent text-[#161616] transition-colors hover:border-[#1F4D3A] hover:text-[#1F4D3A]"
            >
              Terms of Service
            </button>
            <span aria-hidden="true" className="text-[#D6D2C9]">/</span>
            <button
              type="button"
              onClick={() => setActiveDoc("privacy")}
              className="cursor-pointer border-b border-transparent text-[#161616] transition-colors hover:border-[#1F4D3A] hover:text-[#1F4D3A]"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>

      <LegalModal activeDoc={activeDoc} onClose={() => setActiveDoc(null)} />
    </>
  );
};

export default Footer;

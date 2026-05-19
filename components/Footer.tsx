import { CONTRACT_ADDRESS } from "@/lib/starknet/constants";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-fg-muted)]">
            references
          </div>
          <div className="font-mono text-xs text-[var(--color-fg-dim)] break-all leading-relaxed">
            contract{" "}
            <a
              href={`https://voyager.online/contract/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-fg)] hover:text-[var(--color-accent)]"
            >
              {CONTRACT_ADDRESS}
            </a>
          </div>
          <p className="font-mono text-[11px] text-[var(--color-fg-muted)] max-w-prose leading-relaxed">
            Numbers on this page are read live from Starknet mainnet, except
            baseline metrics (block time, daily totals, Cairo steps) which were
            measured over a 24-hour window on 2026-05-13. Built as a
            non-commercial visualizer of a public on-chain primitive.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 md:justify-end font-mono text-xs">
          <FooterLink href="https://voyager.online/contract/0x020d2431ba27021073cae53dab6d818b9e15f79e13639fd4f040f5b41a617fb6">
            voyager
          </FooterLink>
          <FooterLink href="https://app.avnu.fi">avnu</FooterLink>
          <FooterLink href="https://www.0d.finance">0d finance</FooterLink>
          <FooterLink href="https://www.starknet.io">starknet</FooterLink>
        </nav>
      </div>
    </footer>
  );
}

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[var(--color-fg-dim)] hover:text-[var(--color-fg)] transition-colors"
    >
      {children}
    </a>
  );
}

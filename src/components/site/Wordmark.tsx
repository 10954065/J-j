/** Typographic wordmark — stands in until the client supplies logo artwork. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex flex-col leading-none ${className}`}>
      <span className="font-display text-[1.65rem] tracking-[-0.01em] md:text-[1.85rem]">
        Jay <em className="italic">Jordans</em>
      </span>
      <span className="mt-1 text-[0.55rem] font-semibold uppercase tracking-[0.42em] opacity-75">Aburi · Ghana</span>
    </span>
  );
}

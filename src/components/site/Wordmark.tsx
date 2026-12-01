/** Typographic wordmark in spaced serif capitals — stands in until the client supplies logo artwork. */
export function Wordmark({ className = "", size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={`flex flex-col items-center leading-none ${className}`}>
      <span className={`mr-[-0.32em] font-display font-normal uppercase tracking-[0.32em] ${size === "lg" ? "text-[clamp(2rem,1rem+4vw,4.5rem)]" : "text-[1.2rem] md:text-[1.35rem]"}`}>
        Jay Jordans
      </span>
      <span className={`mt-1.5 font-semibold uppercase tracking-[0.5em] opacity-70 ${size === "lg" ? "text-[0.7rem]" : "text-[0.5rem]"}`}>Aburi · Ghana</span>
    </span>
  );
}

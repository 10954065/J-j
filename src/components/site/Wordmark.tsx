/** Typographic wordmark in serif capitals — stands in until the client supplies logo artwork. */
export function Wordmark({ className = "", size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <span className={`flex flex-col items-center leading-none ${className}`}>
      <span className={`mr-[-0.1em] font-display font-normal uppercase tracking-[0.1em] ${large ? "text-[clamp(2rem,1.2rem+2.4vw,3.2rem)]" : "text-[1.45rem] md:text-[1.75rem]"}`}>
        Jay Jordans
      </span>
      <span className={`mt-1 font-sans font-medium uppercase tracking-[0.42em] opacity-80 ${large ? "text-[0.6rem]" : "text-[0.45rem]"}`}>Aburi · Ghana</span>
    </span>
  );
}

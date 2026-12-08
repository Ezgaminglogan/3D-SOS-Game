import { DEVELOPER } from "@/lib/brand";

const link = "font-bold underline decoration-2 underline-offset-4 hover:bg-accent hover:text-on-accent focus-visible:outline-3 focus-visible:outline-accent";

export function DevCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs leading-relaxed ${className}`}>
      Made by <b>{DEVELOPER.name}</b>
      {" · "}
      <a href={DEVELOPER.github} target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
      {" · "}
      <a href={DEVELOPER.portfolio} target="_blank" rel="noopener noreferrer" className={link}>Portfolio</a>
    </p>
  );
}

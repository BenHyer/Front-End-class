type AnswerCardProps = {
  text: string;
  disabled?: boolean; // e.g. your own answer while voting
  selected?: boolean;
  onSelect?(): void; // given while voting: the card becomes a button
  author?: string; // results only
  votes?: number; // results only
  isTurnPlayerAnswer?: boolean; // results only
};

// One answer. Anonymous and pickable while voting; shows who wrote it
// and how many votes it got on the results.
export default function AnswerCard({ text, disabled, selected, onSelect, author, votes, isTurnPlayerAnswer }: AnswerCardProps) {
  const base = "w-full rounded-2xl border-2 p-4 text-left text-lg transition";
  const look = selected
    ? "border-fuchsia-400 bg-fuchsia-500/20"
    : isTurnPlayerAnswer
      ? "border-amber-400/70 bg-slate-800"
      : "border-transparent bg-slate-800";

  const body = (
    <>
      {/* React escapes text, so an answer containing HTML is shown as-is. */}
      <span className="block break-words">{text}</span>
      {/* Shown in words too, so the pick isn't marked by color alone. */}
      {selected && <span className="mt-1 block text-sm font-semibold text-fuchsia-300">Your pick</span>}
      {disabled && onSelect && <span className="mt-1 block text-sm text-slate-400">Your answer</span>}
      {(author !== undefined || votes !== undefined) && (
        <span className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
          {author !== undefined && <span className="font-semibold">{author}</span>}
          {votes !== undefined && <span>{votes} {votes === 1 ? "vote" : "votes"}</span>}
          {isTurnPlayerAnswer && <span className="rounded-full bg-amber-400 px-2 font-bold text-amber-950">Real answer</span>}
        </span>
      )}
    </>
  );

  if (!onSelect) return <div className={`${base} ${look}`}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`${base} ${look} enabled:hover:border-fuchsia-400/60 disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {body}
    </button>
  );
}

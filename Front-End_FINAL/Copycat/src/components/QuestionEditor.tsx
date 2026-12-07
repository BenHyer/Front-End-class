import { LIMITS } from "../lib/parseQuestionText";

type QuestionEditorProps = {
  index: number; // 0-based; shown as "Question 1"
  value: string;
  onChange(value: string): void;
  onRemove(): void;
};

// One editable question row in the Deck Editor.
export default function QuestionEditor({ index, value, onChange, onRemove }: QuestionEditorProps) {
  const label = `Question ${index + 1}`;
  return (
    <div className="flex items-center gap-2">
      <span className="w-6 text-right text-sm text-slate-500">{index + 1}.</span>
      <input
        aria-label={label}
        value={value}
        maxLength={LIMITS.question}
        onChange={(e) => onChange(e.target.value)}
        placeholder="What is {player}'s favorite…?"
        className="flex-1 rounded-xl bg-slate-800 px-4 py-2"
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-red-400"
      >
        ✕
      </button>
    </div>
  );
}

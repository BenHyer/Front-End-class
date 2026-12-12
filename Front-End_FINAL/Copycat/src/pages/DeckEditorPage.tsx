// =====================================================================
// DeckEditorPage: create a deck (/decks/new) or edit one (/decks/:id/edit)
// =====================================================================

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, createDeckRequest, fetchDeckById, updateDeckRequest, type DeckInput } from "../api";
import QuestionEditor from "../components/QuestionEditor";
import { LIMITS, parseQuestionText } from "../lib/parseQuestionText";
import { CATEGORIES } from "../lib/categories";
import { usePageTitle } from "../lib/usePageTitle";

type Row = { key: number; text: string };
type Errors = Partial<Record<"title" | "topic" | "description" | "questions" | "import" | "form", string>>;

let nextKey = 0;
const row = (text = ""): Row => ({ key: nextKey++, text });

function validate(title: string, topic: string, questions: string[]): Errors {
  const errors: Errors = {};
  if (!title) errors.title = "Title is required";
  if (!topic) errors.topic = "Choose a category";
  if (questions.length === 0) errors.questions = "Add at least one question";
  return errors;
}

export default function DeckEditorPage() {
  const { deckId } = useParams();
  const isEdit = Boolean(deckId);
  usePageTitle(isEdit ? "Edit deck" : "New deck");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [newRowKey, setNewRowKey] = useState<number | null>(null); // focus this row when it appears

  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState(""); // stored as "topic"; shown as "Category"
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>([row()]);
  const [errors, setErrors] = useState<Errors>({});

  // Editing: load the deck once and fill the form.
  const existing = useQuery({ queryKey: ["decks", deckId], queryFn: () => fetchDeckById(deckId!), enabled: isEdit });
  const loaded = useRef(false);
  useEffect(() => {
    if (!existing.data || loaded.current) return;
    loaded.current = true;
    setTitle(existing.data.title);
    // An older deck may have a free-text topic that isn't a category anymore:
    // leave the dropdown blank so the admin picks one.
    const known = (CATEGORIES as readonly string[]).includes(existing.data.topic);
    setTopic(known ? existing.data.topic : "");
    setDescription(existing.data.description);
    setRows(existing.data.questions.map((q) => row(q.text)));
  }, [existing.data]);

  const save = useMutation({
    mutationFn: (input: DeckInput) =>
      isEdit ? updateDeckRequest(deckId!, input).then(() => deckId!) : createDeckRequest(input).then((d) => d.id),
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["decks"] });
      toast.success("Deck saved");
      navigate(`/decks/${id}`);
    },
    onError: (err) => {
      const apiErr = err instanceof ApiError ? err : null;
      setErrors({ ...(apiErr?.errors ?? {}), form: apiErr?.message ?? "Couldn't save the deck" });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const questions = rows.map((r) => r.text.trim()).filter(Boolean);
    const found = validate(title.trim(), topic, questions);
    setErrors(found);
    if (Object.keys(found).length === 0) {
      save.mutate({ title: title.trim(), topic, description: description.trim(), questions });
      return;
    }
    // Put the cursor in the first field that needs fixing.
    const firstBad = found.title ? "title" : found.topic ? "topic" : "question-0";
    document.getElementById(firstBad)?.focus();
  }

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow importing the same file again
    if (!file) return;
    if (file.type !== "text/plain" && !file.name.toLowerCase().endsWith(".txt")) {
      setErrors((old) => ({ ...old, import: "Choose a plain-text (.txt) file" }));
      return;
    }
    const questions = parseQuestionText(await file.text());
    if (questions.length === 0) {
      setErrors((old) => ({ ...old, import: "No questions found in that file" }));
      return;
    }
    // Replace empty rows, keep the ones already written.
    setRows((old) => [...old.filter((r) => r.text.trim()), ...questions.map((q) => row(q.slice(0, LIMITS.question)))]);
    setErrors((old) => ({ ...old, import: undefined, questions: undefined }));
    toast.success(`Imported ${questions.length} question${questions.length === 1 ? "" : "s"}`);
  }

  const updateRow = (key: number, text: string) => setRows((old) => old.map((r) => (r.key === key ? { ...r, text } : r)));
  const removeRow = (key: number) => {
    setRows((old) => old.filter((r) => r.key !== key));
    // The focused ✕ button is gone: keep keyboard focus nearby.
    addButton.current?.focus();
  };
  const addRow = () => {
    const r = row();
    setRows((old) => [...old, r]);
    setNewRowKey(r.key);
  };

  // Ties an error message to its field (read with the field by screen readers).
  const errorProps = (name: keyof Errors) =>
    errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  if (isEdit && existing.isPending) return <p role="status">Loading deck…</p>;
  if (isEdit && existing.isError) return <p role="alert" className="text-red-400">{existing.error.message}</p>;

  const inputClass = "w-full rounded-xl bg-slate-800 px-4 py-3";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <h1 className="text-3xl font-bold">{isEdit ? "Edit deck" : "New deck"}</h1>

      <div className="space-y-1">
        <label htmlFor="title" className="block text-sm text-slate-300">Title</label>
        <input id="title" value={title} maxLength={LIMITS.title} onChange={(e) => setTitle(e.target.value)} {...errorProps("title")} className={inputClass} />
        {errors.title && <p id="title-error" className="text-sm text-red-400">{errors.title}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="topic" className="block text-sm text-slate-300">Category</label>
        <select id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} {...errorProps("topic")} className={inputClass}>
          <option value="">Choose a category…</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.topic && <p id="topic-error" className="text-sm text-red-400">{errors.topic}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="description" className="block text-sm text-slate-300">Description (optional)</label>
        <input
          id="description"
          value={description}
          maxLength={LIMITS.description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Hidden habits and alter egos."
          {...errorProps("description")}
          className={inputClass}
        />
        {errors.description && <p id="description-error" className="text-sm text-red-400">{errors.description}</p>}
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Questions</h2>
        <p className="text-sm text-slate-400">
          Use <code className="text-fuchsia-300">{"{player}"}</code> for the player the question is about, e.g. “What is {"{player}"}'s favorite movie?”
        </p>
        {rows.map((r, i) => (
          <QuestionEditor
            key={r.key}
            index={i}
            value={r.text}
            focusOnMount={r.key === newRowKey}
            errorId={i === 0 && errors.questions ? "questions-error" : undefined}
            onChange={(t) => updateRow(r.key, t)}
            onRemove={() => removeRow(r.key)}
          />
        ))}
        {errors.questions && <p id="questions-error" className="text-sm text-red-400">{errors.questions}</p>}

        <div className="flex flex-wrap gap-2">
          <button ref={addButton} type="button" onClick={addRow} className="rounded-xl bg-slate-800 px-4 py-2">
            + Add question
          </button>
          <button type="button" onClick={() => fileInput.current?.click()} className="rounded-xl bg-slate-800 px-4 py-2">
            Import .txt
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,text/plain"
            aria-label="Import .txt"
            onChange={handleImport}
            className="hidden"
          />
        </div>
        {errors.import && <p role="alert" className="text-sm text-red-400">{errors.import}</p>}
      </section>

      {errors.form && <p role="alert" className="text-red-400">{errors.form}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={save.isPending}
          className="flex-1 rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50"
        >
          {save.isPending ? "Saving…" : "Save deck"}
        </button>
        <button type="button" onClick={() => navigate(-1)} className="rounded-xl px-4 py-3 text-slate-300 hover:bg-slate-800">
          Cancel
        </button>
      </div>
    </form>
  );
}

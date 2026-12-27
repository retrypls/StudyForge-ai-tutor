"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { DeleteMaterialButton } from "@/components/delete-material-button";
import { SUBJECTS } from "@/lib/subjects";
import {
  QUESTION_TYPE_LABELS,
  type QuestionTypeChoice,
} from "@/lib/question-types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Material = {
  id: string;
  title: string;
  sourceType: string;
  subject: string;
  length: number;
  files: string[];
};

const DIFFICULTIES = [
  { value: "easy", label: "Easy", hint: "Straight from the lines" },
  { value: "medium", label: "Medium", hint: "Recall plus some reasoning" },
  { value: "hard", label: "Hard", hint: "Terms and subtle differences" },
] as const;

const QUESTION_TYPE_OPTIONS: {
  value: QuestionTypeChoice;
  label: string;
  hint: string;
}[] = [
  { value: "mixed", label: "Mixed", hint: "A blend of all question types" },
  {
    value: "mcq",
    label: QUESTION_TYPE_LABELS.mcq,
    hint: "Four options, one correct answer",
  },
  {
    value: "true_false",
    label: QUESTION_TYPE_LABELS.true_false,
    hint: "Decide whether a statement is true",
  },
  {
    value: "fill_blank",
    label: QUESTION_TYPE_LABELS.fill_blank,
    hint: "Type the missing word or phrase",
  },
  {
    value: "short_answer",
    label: QUESTION_TYPE_LABELS.short_answer,
    hint: "Answer in one to three words",
  },
  {
    value: "match",
    label: QUESTION_TYPE_LABELS.match,
    hint: "Pair each term with its meaning",
  },
];

export default function NewWorksheetPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialId, setMaterialId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(
    "medium",
  );
  const [mode, setMode] = useState<"test" | "practice">("practice");
  const [questionType, setQuestionType] =
    useState<QuestionTypeChoice>("mixed");

  const [pastedText, setPastedText] = useState("");
  const [pastedSourceType, setPastedSourceType] = useState("text");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [materialError, setMaterialError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    try {
      const response = await fetch("/api/materials");
      if (!response.ok) return;
      const data = await response.json();
      const list = data.materials as Material[];
      setMaterials(list);
      setMaterialId((current) =>
        list.some((item) => item.id === current)
          ? current
          : (list[0]?.id ?? ""),
      );
    } catch {
      // Keep whatever materials are already loaded.
    }
  }, []);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setPendingFiles((current) => {
      const seen = new Set(current.map((file) => `${file.name}:${file.size}`));
      const next = [...current];
      for (const file of incoming) {
        const key = `${file.name}:${file.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(file);
        }
      }
      return next;
    });
  }

  function removePendingFile(index: number) {
    setPendingFiles((current) => current.filter((_, i) => i !== index));
  }

  async function uploadFiles() {
    if (pendingFiles.length === 0) return;
    if (!subject) {
      setMaterialError("Select a subject before adding files.");
      return;
    }

    setUploading(true);
    setMaterialError(null);
    setWarning(null);

    const form = new FormData();
    for (const file of pendingFiles) form.append("file", file);
    form.append(
      "title",
      pendingFiles.length === 1
        ? pendingFiles[0].name.replace(/\.[^.]+$/, "")
        : `${pendingFiles[0].name.replace(/\.[^.]+$/, "")} and ${pendingFiles.length - 1} more`,
    );
    form.append("subject", subject);

    try {
      const response = await fetch("/api/materials", {
        method: "POST",
        body: form,
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMaterialError(
          data.warning ?? data.error ?? "We could not read those files. Try another set.",
        );
        if (data.warning) setWarning(data.warning);
        return;
      }

      toast.success(
        pendingFiles.length > 1
          ? `${pendingFiles.length} files added`
          : "Material added",
      );
      setMaterialId(data.material.id);
      setWarning(data.warning ?? null);
      setPendingFiles([]);
      await loadMaterials();
    } catch {
      setMaterialError(
        "We could not reach the server. Check your connection and try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function savePastedText() {
    if (!subject) {
      setMaterialError("Select a subject before saving your notes.");
      return;
    }

    setUploading(true);
    setMaterialError(null);
    setWarning(null);

    try {
      const form = new FormData();
      form.append("text", pastedText);
      form.append("title", title || "Pasted notes");
      form.append("subject", subject);
      form.append("sourceType", pastedSourceType);

      const response = await fetch("/api/materials", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMaterialError(
          data.warning ?? data.error ?? "We could not save that text.",
        );
        if (data.warning) setWarning(data.warning);
        return;
      }

      toast.success("Material added");
      setPastedText("");
      setPastedSourceType("text");
      setMaterialId(data.material.id);
      setWarning(null);
      await loadMaterials();
    } catch {
      setMaterialError(
        "We could not reach the server. Check your connection and try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function createWorksheet() {
    if (!materialId) {
      setError("Add or choose the material for this worksheet first.");
      return;
    }
    if (!subject) {
      setError("Choose a subject before building the worksheet.");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const response = await fetch("/api/worksheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materialId,
          title: title || undefined,
          count,
          difficulty,
          mode,
          questionType,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "We could not build the worksheet. Try again.");
        setCreating(false);
        return;
      }

      if (data.questionCount < count) {
        toast.info(
          `We built ${data.questionCount} questions from this material, which is what it supports.`,
        );
      }

      router.push(`/worksheets/${data.worksheet.id}`);
    } catch {
      setError(
        "We could not reach the server. Check your connection and try again.",
      );
      setCreating(false);
    }
  }

  const buildBlocker = !materialId
    ? "Add or choose the material for this worksheet first."
    : !subject
      ? "Choose a subject above to unlock building."
      : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Build a worksheet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add the material you want to practise, then choose how the questions
          should look.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">1. Your material</h2>

        <Card>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">
                Subject <span className="text-destructive">*</span>
              </Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger id="subject" className="w-full sm:w-72">
                  <SelectValue placeholder="Choose a subject" />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Required to add material and to build a worksheet. Choose Physics,
                Mathematics, Biology, Chemistry or English. We check every file
                against this subject with AI before adding it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".pdf,.docx,.pptx,.txt,.md,image/*"
                className="hidden"
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
              >
                <FileUp className="mr-2 size-4" aria-hidden="true" />
                Add files
              </Button>
              <p className="text-xs text-muted-foreground">
                Choose one or more PDFs, documents, presentations or photos.
                Images are read with OCR.
              </p>
            </div>

            {pendingFiles.length > 0 ? (
              <div className="space-y-3">
                <ul className="space-y-2">
                  {pendingFiles.map((file, index) => (
                    <li
                      key={`${file.name}:${file.size}:${index}`}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {file.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removePendingFile(index)}
                        disabled={uploading}
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="text-destructive" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={uploadFiles}
                    disabled={uploading || !subject}
                  >
                    {uploading ? (
                      <>
                        <Loader2
                          className="mr-2 size-4 animate-spin"
                          aria-hidden="true"
                        />
                        Reading…
                      </>
                    ) : (
                      `Add ${pendingFiles.length} ${
                        pendingFiles.length === 1 ? "file" : "files"
                      } as material`
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPendingFiles([])}
                    disabled={uploading}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="pasted">Or paste your notes</Label>
              <Textarea
                id="pasted"
                value={pastedText}
                onChange={(event) => setPastedText(event.target.value)}
                placeholder="Paste a chapter, notes or an article here…"
                className="min-h-32"
              />
              <Button
                type="button"
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={savePastedText}
                disabled={uploading || !subject || pastedText.trim().length < 80}
              >
                {uploading ? "Saving…" : "Save pasted text"}
              </Button>
              {!subject ? (
                <p className="text-xs text-muted-foreground">
                  Choose a subject above to save this material.
                </p>
              ) : null}
            </div>

            {materialError ? (
              <p className="text-sm text-destructive" role="alert">
                {materialError}
              </p>
            ) : null}

            {warning ? (
              <p className="text-sm text-muted-foreground">{warning}</p>
            ) : null}
          </CardContent>
        </Card>

        {materials.length > 0 ? (
          <div className="space-y-2">
            <Label htmlFor="material">Material</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={materialId} onValueChange={setMaterialId}>
                <SelectTrigger
                  id="material"
                  className="min-w-0 flex-1 sm:max-w-96"
                >
                  <SelectValue placeholder="Choose the material to use" />
                </SelectTrigger>
                <SelectContent>
                  {materials.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.title} · {item.sourceType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {materialId ? (
                <DeleteMaterialButton
                  materialId={materialId}
                  title={
                    materials.find((item) => item.id === materialId)?.title ??
                    "this material"
                  }
                  onDeleted={() => {
                    setMaterialId("");
                    void loadMaterials();
                  }}
                />
              ) : null}
            </div>
            {(() => {
              const selected = materials.find((item) => item.id === materialId);
              return selected?.files?.length ? (
                <p className="text-xs text-muted-foreground">
                  {selected.files.length}{" "}
                  {selected.files.length === 1 ? "file" : "files"}:{" "}
                  {selected.files.join(", ")}
                </p>
              ) : null;
            })()}
          </div>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">2. Worksheet settings</h2>

        <Card>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Worksheet name</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Optional — we will name it for you"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="count">Number of questions</Label>
                <span className="text-sm font-medium tabular-nums">
                  {count}
                </span>
              </div>
              <Slider
                id="count"
                min={1}
                max={100}
                step={1}
                value={[count]}
                onValueChange={(value) => setCount(value[0])}
              />
            </div>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Question type</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {QUESTION_TYPE_OPTIONS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setQuestionType(item.value)}
                    aria-pressed={questionType === item.value}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      questionType === item.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted"
                    }`}
                  >
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.hint}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Difficulty</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDifficulty(item.value)}
                    aria-pressed={difficulty === item.value}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      difficulty === item.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted"
                    }`}
                  >
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.hint}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Mode</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode("practice")}
                  aria-pressed={mode === "practice"}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === "practice"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="block text-sm font-medium">Practice</span>
                  <span className="block text-xs text-muted-foreground">
                    Hints on every wrong answer, marked as you go.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("test")}
                  aria-pressed={mode === "test"}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    mode === "test"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="block text-sm font-medium">Test</span>
                  <span className="block text-xs text-muted-foreground">
                    No hints. You see the answer key and review at the end.
                  </span>
                </button>
              </div>
            </fieldset>

            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            <Button
              className="w-full sm:w-auto"
              onClick={createWorksheet}
              disabled={Boolean(buildBlocker) || creating || uploading}
            >
              {creating ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                  Building…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 size-4" aria-hidden="true" />
                  Build worksheet
                </>
              )}
            </Button>
            {buildBlocker ? (
              <p className="text-xs text-muted-foreground">{buildBlocker}</p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

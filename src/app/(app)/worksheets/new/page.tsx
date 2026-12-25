"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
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
};

const DIFFICULTIES = [
  { value: "easy", label: "Easy", hint: "Straight from the lines" },
  { value: "medium", label: "Medium", hint: "Recall plus some reasoning" },
  { value: "hard", label: "Hard", hint: "Terms and subtle differences" },
] as const;

export default function NewWorksheetPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialId, setMaterialId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("General");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(
    "medium",
  );
  const [mode, setMode] = useState<"test" | "practice">("practice");

  const [pastedText, setPastedText] = useState("");
  const [pastedSourceType, setPastedSourceType] = useState("text");
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    const response = await fetch("/api/materials");
    if (!response.ok) return;
    const data = await response.json();
    setMaterials(data.materials as Material[]);
    setMaterialId((current) => current || (data.materials[0]?.id ?? ""));
  }, []);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  async function uploadFile(file: File) {
    setUploading(true);
    setError(null);
    setWarning(null);

    const isImage = file.type.startsWith("image/");

    if (isImage) {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/ocr", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data.error ?? "We could not read that image. Try a clearer picture or paste the text.",
        );
        setUploading(false);
        return;
      }

      setPastedText(data.text ?? "");
      setPastedSourceType("image");
      setWarning(
        `Text read from the image with ${data.confidence}% confidence. Correct it below, then save it as your material.`,
      );
      setUploading(false);
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("title", file.name.replace(/\.[^.]+$/, ""));
    form.append("subject", subject);

    const response = await fetch("/api/materials", { method: "POST", body: form });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.warning ?? data.error ?? "We could not read that file. Try another one.");
      if (data.warning) setWarning(data.warning);
      setUploading(false);
      return;
    }

    toast.success("Material added");
    setMaterialId(data.material.id);
    setWarning(data.warning ?? null);
    setUploading(false);
    await loadMaterials();
  }

  async function savePastedText() {
    setUploading(true);
    setError(null);
    setWarning(null);

    const form = new FormData();
    form.append("text", pastedText);
    form.append("title", title || "Pasted notes");
    form.append("subject", subject);
    form.append("sourceType", pastedSourceType);

    const response = await fetch("/api/materials", { method: "POST", body: form });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.warning ?? data.error ?? "We could not save that text.");
      if (data.warning) setWarning(data.warning);
      setUploading(false);
      return;
    }

    toast.success("Material added");
    setPastedText("");
    setPastedSourceType("text");
    setMaterialId(data.material.id);
    setWarning(null);
    await loadMaterials();
    setUploading(false);
  }

  async function createWorksheet() {
    if (!materialId) {
      setError("Add your material first.");
      return;
    }

    setCreating(true);
    setError(null);

    const response = await fetch("/api/worksheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        materialId,
        title: title || undefined,
        count,
        difficulty,
        mode,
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
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Build a worksheet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add the material you want to practise, then choose how the questions
          should look.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">1. Your material</h2>

        <Card>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,.pptx,.txt,.md,image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadFile(file);
                  event.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                    Reading…
                  </>
                ) : (
                  <>
                    <FileUp className="mr-2 size-4" aria-hidden="true" />
                    Upload PDF, document or presentation
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                Images are read with OCR — you can correct the text afterwards.
              </p>
            </div>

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
                onClick={savePastedText}
                disabled={uploading || pastedText.trim().length < 80}
              >
                {uploading ? "Saving…" : "Save pasted text"}
              </Button>
            </div>

            {warning ? (
              <p className="text-sm text-muted-foreground">{warning}</p>
            ) : null}
          </CardContent>
        </Card>

        {materials.length > 0 ? (
          <div className="space-y-2">
            <Label htmlFor="material">Material</Label>
            <Select value={materialId} onValueChange={setMaterialId}>
              <SelectTrigger id="material" className="w-full sm:w-96">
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
          </div>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">2. Worksheet settings</h2>

        <Card>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Worksheet name</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Optional — we will name it for you"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="e.g. Chemistry"
                />
              </div>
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

            <Button onClick={createWorksheet} disabled={creating}>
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
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

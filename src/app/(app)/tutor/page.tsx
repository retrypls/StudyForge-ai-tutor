"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ChatMarkdown } from "@/components/chat-markdown";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: string[];
};

const STARTERS = [
  "Explain the topics in my latest material",
  "How do I solve a quadratic equation?",
  "Review my recent practice scores",
];

export default function TutorPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;

    const userId = `u-${Date.now()}`;
    setInput("");
    setError(null);
    setPending(true);
    setMessages((previous) => [
      ...previous,
      { id: userId, role: "user", text: message },
    ]);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "The tutor could not answer just now. Try again.");
        setMessages((previous) =>
          previous.filter((item) => item.id !== userId),
        );
        setInput((current) => current || message);
        return;
      }

      setMessages((previous) => [
        ...previous,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.text,
          sources: data.sources,
        },
      ]);
      setSuggestions(data.followups ?? []);
    } catch {
      setError(
        "We could not reach the server. Check your connection and try again.",
      );
      setMessages((previous) => previous.filter((item) => item.id !== userId));
      setInput((current) => current || message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Tutor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask about your material, a syllabus topic, or your own performance.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Start with a question. The tutor answers from your uploaded
                material and the CBSE / ICSE syllabus.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {STARTERS.map((starter) => (
                  <Button
                    key={starter}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto max-w-full whitespace-normal py-2 text-left"
                    onClick={() => void send(starter)}
                  >
                    {starter}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.role === "user"
                      ? "ml-auto max-w-[85%] break-words rounded-xl bg-primary px-4 py-2.5 text-sm text-primary-foreground"
                      : "max-w-[92%] min-w-0 space-y-2 break-words"
                  }
                >
                  {message.role === "user" ? (
                    message.text
                  ) : (
                    <>
                      <ChatMarkdown text={message.text} />
                      {message.sources && message.sources.length > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          From your material: {message.sources.join(", ")}
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              ))}

              {pending ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Thinking…
                </div>
              ) : null}
            </div>
          )}

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a doubt, or ask for a topic to be taught…"
              className="min-h-12 resize-none"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={pending || input.trim().length === 0}
            >
              <Send className="size-4" aria-hidden="true" />
            </Button>
          </form>

          {suggestions.length > 0 && !pending ? (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <Button
                  key={suggestion}
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto max-w-full whitespace-normal py-2 text-left text-muted-foreground"
                  onClick={() => void send(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          ) : null}

          <div ref={endRef} />
        </CardContent>
      </Card>
    </div>
  );
}

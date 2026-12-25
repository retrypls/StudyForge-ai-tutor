"use client";

import { useState } from "react";
import { Music, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUNO_EMBED_URL = "https://suno.com/embed/21439e70-b74e-4bad-81b4-c790f5936a08";

export function AmbientMusic() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <div className="flex flex-col items-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setOpen(false)}
            aria-label="Hide ambient music"
          >
            <X aria-hidden="true" />
          </Button>
          <div className="overflow-hidden rounded-xl border bg-background shadow-lg">
            <iframe
              src={SUNO_EMBED_URL}
              width="760"
              height="240"
              frameBorder={0}
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Ambient music"
              className="block h-[120px] w-[280px] sm:h-[240px] sm:w-[760px]"
            />
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          aria-label="Show ambient music"
        >
          <Music aria-hidden="true" />
          Ambient music
        </Button>
      )}
    </div>
  );
}

"use client";

import { Check, Copy, Phone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

// The phone number is never in this site's files. When the contact gate is configured at build
// time, a visitor can ask for it: Cloudflare Turnstile checks they are a person (its script loads
// only after the click), and the gate Worker returns the number. Unset: renders nothing.
const GATE = process.env.NEXT_PUBLIC_CONTACT_GATE_URL;
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | null = null;
function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return (loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    s.onerror = () => {
      loading = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(s);
  }));
}

type State = { k: "idle" } | { k: "checking" } | { k: "shown"; phone: string } | { k: "error"; msg: string };

export function PhoneReveal() {
  const [state, setState] = useState<State>({ k: "idle" });
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (widget.current) window.turnstile?.remove(widget.current);
    },
    [],
  );

  const exchange = useCallback(async (token: string) => {
    try {
      const r = await fetch(`${GATE!.replace(/\/$/, "")}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        credentials: "omit",
        cache: "no-store",
      });
      const body = (await r.json().catch(() => ({}))) as { phone?: string };
      if (r.ok && body.phone) setState({ k: "shown", phone: body.phone });
      else setState({ k: "error", msg: "The check didn't pass. Try again, or email instead." });
    } catch {
      setState({ k: "error", msg: "Couldn't reach the contact gate. Email works too." });
    }
  }, []);

  const start = useCallback(async () => {
    setState({ k: "checking" });
    try {
      const ts = await loadTurnstile();
      if (widget.current) {
        ts.reset(widget.current);
        return;
      }
      widget.current = ts.render(box.current!, {
        sitekey: SITE_KEY,
        action: "reveal-phone",
        theme: "dark",
        appearance: "interaction-only",
        callback: (token: string) => void exchange(token),
        "error-callback": () => setState({ k: "error", msg: "The check couldn't run here. Email works too." }),
        "expired-callback": () => widget.current && ts.reset(widget.current),
      });
    } catch {
      setState({ k: "error", msg: "Couldn't load the check. Email works too." });
    }
  }, [exchange]);

  if (!GATE || !SITE_KEY) return null;

  return (
    <div className="mt-6 border-t border-border pt-5">
      <p className="hud">phone</p>
      {state.k === "shown" ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <a href={`tel:${state.phone.replace(/[^+0-9]/g, "")}`} className="font-mono text-lg font-semibold link-mono">
            {state.phone}
          </a>
          <button
            type="button"
            aria-label="Copy phone number"
            onClick={async () => {
              await navigator.clipboard?.writeText(state.phone).catch(() => undefined);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex size-9 items-center justify-center rounded-md border border-border-strong hover:border-signal"
          >
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">Shown after a quick check that you&apos;re a person, so bots can&apos;t collect it.</p>
          <button
            type="button"
            data-track="contact"
            disabled={state.k === "checking"}
            onClick={() => void start()}
            className="mt-3 inline-flex h-10 items-center gap-2 rounded-md border border-border-strong px-4 font-mono text-sm hover:border-signal disabled:opacity-60"
          >
            <Phone className="size-4" />
            {state.k === "checking" ? "Checking…" : "Reveal number"}
          </button>
          {state.k === "error" && (
            <p role="alert" className="mt-2 text-sm text-warning">
              {state.msg}
            </p>
          )}
        </>
      )}
      <div ref={box} className="mt-3 empty:hidden" />
    </div>
  );
}

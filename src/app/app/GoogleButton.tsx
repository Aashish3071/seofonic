"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { googleToken } from "./actions";

type GoogleId = {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (response: { credential?: string }) => void;
    use_fedcm_for_button?: boolean;
    context?: "signin" | "signup" | "use";
    ux_mode?: "popup";
  }): void;
  renderButton(
    parent: HTMLElement,
    options: Record<string, string | number>,
  ): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT = "https://accounts.google.com/gsi/client";

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    let tag = document.querySelector<HTMLScriptElement>(
      `script[src="${SCRIPT}"]`,
    );
    if (!tag) {
      tag = document.createElement("script");
      tag.src = SCRIPT;
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener("load", () => resolve(), { once: true });
    tag.addEventListener("error", () => reject(new Error("gsi")), {
      once: true,
    });
  });
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Google's own sign-in button. Google signs the person in on seofonic.com
 * itself and hands back a signed token, which Supabase checks. So Google's
 * screen names Seofonic's address, not the Supabase project's, and nobody is
 * sent away and back.
 */
export function GoogleButton({
  clientId,
  register,
}: {
  clientId: string;
  register?: boolean;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    const raw = crypto.randomUUID() + crypto.randomUUID();
    Promise.all([loadScript(), sha256(raw)])
      .then(([, hashed]) => {
        const id = window.google?.accounts.id;
        if (!live || !id || !holder.current) return;
        id.initialize({
          client_id: clientId,
          nonce: hashed,
          context: register ? "signup" : "signin",
          ux_mode: "popup",
          use_fedcm_for_button: true,
          callback: ({ credential }) => {
            if (!credential) return setFailed(true);
            start(() => googleToken(credential, raw));
          },
        });
        holder.current.replaceChildren();
        id.renderButton(holder.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: register ? "signup_with" : "continue_with",
          logo_alignment: "center",
          width: Math.min(holder.current.offsetWidth || 400, 400),
        });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [clientId, register]);

  return (
    <div className="account__google">
      <div ref={holder} aria-busy={pending} />
      {pending && <p role="status">Signing you in…</p>}
      {failed && (
        <p role="alert" className="account__alert">
          Google sign-in couldn’t load. Check that your browser allows
          accounts.google.com, or use email.
        </p>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { routes } from "./routes";

const DEFAULT_NOTE = "Free. No account or card needed.";

/** Turns "example.com", "https://example.com/" etc. into a full URL, or null. */
export function normaliseUrl(value: string): string | null {
  const host = value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  if (!host) return null;
  try {
    const url = new URL(`https://${host}`);
    return url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Website address field that opens the free audit. Works as a plain GET form
 * without JavaScript; with it, the address is checked before leaving the page.
 */
export function UrlForm({
  onUrl,
  defaultValue,
  busy = false,
}: {
  /** Run the check on this page instead of opening the audit page. */
  onUrl?: (url: string) => void;
  defaultValue?: string;
  busy?: boolean;
} = {}) {
  const router = useRouter();
  const noteId = useId();
  const [error, setError] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem(
      "url",
    ) as HTMLInputElement;
    const url = normaliseUrl(input.value);
    if (!url) {
      setError(true);
      input.focus();
      return;
    }
    if (onUrl) onUrl(url);
    else router.push(`${routes.audit}?url=${encodeURIComponent(url)}`);
  }

  return (
    <form
      className="url-form"
      action={routes.audit}
      method="get"
      noValidate
      onSubmit={onSubmit}
    >
      <label className="url-form__field">
        <span className="visually-hidden">Your website address</span>
        <span className="url-form__prefix" aria-hidden="true">
          https://
        </span>
        <input
          className="url-form__input"
          type="text"
          name="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="yourbusiness.com"
          defaultValue={defaultValue}
          required
          aria-describedby={noteId}
          aria-invalid={error || undefined}
          onInput={() => setError(false)}
        />
      </label>
      <button
        className="btn btn--primary"
        type="submit"
        disabled={busy}
        aria-disabled={busy || undefined}
      >
        {busy ? "Checking…" : "Check my website"}
      </button>
      <p
        className="url-form__note"
        id={noteId}
        aria-live="polite"
        data-state={error ? "error" : undefined}
      >
        {error
          ? "Enter a website address, like yourbusiness.com."
          : DEFAULT_NOTE}
      </p>
    </form>
  );
}

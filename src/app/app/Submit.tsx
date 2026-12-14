"use client";
import { useFormStatus } from "react-dom";
export function Submit({ children, busy }: { children: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn--primary account__wide" disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}

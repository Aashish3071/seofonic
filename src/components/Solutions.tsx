"use client";
import { useState } from "react";
import Link from "next/link";
const paths = [
  [
    "Search results",
    "People see your listing but choose another business.",
    "A rider needs a repair today. A title like “Our services” gives them no reason to click.",
    "Compare the search with the page title. Add the service, location and any deadline you can confirm.",
    "Website audit",
    "website-health",
    "Search performance",
    "search-performance",
  ],
  [
    "AI answers",
    "An AI answer recommends a competitor.",
    "The customer asks who can fix a puncture before lunch. Your site says “fast repairs” but never gives a deadline.",
    "Check which businesses and sources the answer includes. Make your own page specific enough to answer the same question.",
    "AI SEO",
    "ai-seo",
    "Competitor research",
    "competitor-research",
  ],
  [
    "Client reporting",
    "A client asks which change will help first.",
    "A long list of issues leaves the owner guessing what matters for bookings.",
    "Pick one service page, agree on an edit and compare clicks after publication. Review actual bookings with the client.",
    "SEO planning",
    "seo-assistant",
    "Agency workflow",
    "agencies",
  ],
];
export function Solutions() {
  const [active, setActive] = useState(0);
  const [, title, problem, fix, first, path, second, next] = paths[active];
  return (
    <section className="solutions wrap" id="solutions">
      <div>
        <h2>What’s getting in the way?</h2>
        <div
          className="choices"
          role="group"
          aria-label="Choose your challenge"
        >
          {paths.map(([label], i) => (
            <button
              key={label}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="story" aria-live="polite">
        <h3>{title}</h3>
        <p>{problem}</p>
        <h4>How to fix it</h4>
        <p>{fix}</p>
        <div className="walkLinks">
          <Link className="line" href={"/" + path}>
            {first}
          </Link>
          <Link className="line" href={"/" + next}>
            {second}
          </Link>
        </div>
      </div>
    </section>
  );
}

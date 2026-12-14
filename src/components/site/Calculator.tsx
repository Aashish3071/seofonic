"use client";

import { useState, type CSSProperties } from "react";

// Same weights as the workspace's opportunity score (FR-005).
const factors = [
  {
    id: "relevance",
    name: "Business relevance",
    weight: 30,
    start: 90,
    help: "How closely the search matches what you sell.",
  },
  {
    id: "demand",
    name: "Demand",
    weight: 20,
    start: 70,
    help: "How many people search for it each month.",
  },
  {
    id: "intent",
    name: "Buyer intent",
    weight: 20,
    start: 90,
    help: "How ready the person searching is to buy or book.",
  },
  {
    id: "ease",
    name: "Ease of ranking",
    weight: 20,
    start: 75,
    help: "How realistic it is to reach the first page.",
  },
  {
    id: "gap",
    name: "Gap in your pages",
    weight: 10,
    start: 80,
    help: "How poorly your current pages answer it today.",
  },
] as const;

type FactorId = (typeof factors)[number]["id"];

function verdict(score: number) {
  if (score >= 75) return "Strong opportunity. Write this page first.";
  if (score >= 50) return "Worth doing after your top picks.";
  return "Low priority for now.";
}

export function Calculator() {
  const [query, setQuery] = useState("sourdough delivery near me");
  const [values, setValues] = useState(
    () =>
      Object.fromEntries(factors.map((f) => [f.id, f.start])) as Record<
        FactorId,
        number
      >,
  );

  const parts = factors.map((f) => ({
    ...f,
    points: Math.round((values[f.id] * f.weight) / 100),
  }));
  const score = parts.reduce((sum, p) => sum + p.points, 0);

  return (
    <form className="calc" onSubmit={(event) => event.preventDefault()}>
      <div>
        <div className="calc__search">
          <label htmlFor="calc-query">Search to score</label>
          <input
            id="calc-query"
            type="text"
            value={query}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {factors.map((f) => (
          <div className="calc__field" key={f.id}>
            <label className="calc__label" htmlFor={`calc-${f.id}`}>
              {f.name} <span>{values[f.id]} / 100</span>
            </label>
            <input
              className="range"
              id={`calc-${f.id}`}
              type="range"
              min="0"
              max="100"
              value={values[f.id]}
              style={{ "--fill": `${values[f.id]}%` } as CSSProperties}
              onChange={(event) =>
                setValues({ ...values, [f.id]: Number(event.target.value) })
              }
            />
            <p className="calc__help">{f.help}</p>
          </div>
        ))}
      </div>
      <div className="calc__result" aria-live="polite">
        <p className="calc__query">{query.trim() || "Your search"}</p>
        <p className="calc__score">
          <span>{score}</span>
          <small>/100</small>
        </p>
        <p className="calc__verdict">{verdict(score)}</p>
        <div className="calc__parts">
          {parts.map((p) => (
            <div className="calc__part" key={p.id}>
              <span>
                {p.name} ({p.weight}%)
              </span>
              <b>
                {p.points}/{p.weight}
              </b>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

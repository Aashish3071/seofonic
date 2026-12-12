"use client";
import { useState } from "react";
import { computeOpportunityScore } from "@/lib/keywords/engine";
export function KeywordExample() {
  const [delivery, setDelivery] = useState(true);
  const [fit, setFit] = useState(90);
  const [existing, setExisting] = useState(false);
  const searches = delivery ? 250 : 1800;
  const result = computeOpportunityScore({
    avgMonthlySearches: searches,
    organicDifficultyEstimate: 35,
    businessRelevance: fit,
    intent: delivery ? "transactional" : "informational",
    hasExistingPage: existing,
  });
  return (
    <figure className="fieldExample">
      <figcaption>Try the scoring model</figcaption>
      <label>
        Example search
        <select
          value={delivery ? "order" : "recipe"}
          onChange={(e) => {
            const order = e.target.value === "order";
            setDelivery(order);
            setFit(order ? 90 : 25);
          }}
        >
          <option value="order">Order sourdough for delivery</option>
          <option value="recipe">How to make sourdough</option>
        </select>
      </label>
      <p>
        Sample demand of {searches.toLocaleString("en-US")} searches per month ·
        Difficulty 35/100
      </p>
      <label>
        Business relevance · {fit}/100
        <input
          type="range"
          min="0"
          max="100"
          value={fit}
          onChange={(e) => setFit(+e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={existing}
          onChange={(e) => setExisting(e.target.checked)}
        />{" "}
        A page already covers this topic
      </label>
      <output aria-live="polite">
        Opportunity score <strong>{result.score}/100</strong>
      </output>
    </figure>
  );
}
export function ClickExample() {
  const [views, setViews] = useState(1500);
  const [clicks, setClicks] = useState(60);
  const rate = (clicks / views) * 100;
  return (
    <figure className="fieldExample">
      <figcaption>Compare two 28-day periods</figcaption>
      <p>Previous period · 2,000 impressions and 80 clicks</p>
      <label>
        Current impressions · {views}
        <input
          type="range"
          min="500"
          max="4000"
          step="100"
          value={views}
          onChange={(e) => setViews(+e.target.value)}
        />
      </label>
      <label>
        Current clicks · {clicks}
        <input
          type="range"
          min="0"
          max="180"
          step="5"
          value={clicks}
          onChange={(e) => setClicks(+e.target.value)}
        />
      </label>
      <output aria-live="polite">
        Click rate <strong>4% to {rate.toFixed(1)}%</strong>
      </output>
      <p>
        {rate === 4
          ? "The click rate held steady. Check why the page appeared more or less often."
          : rate < 4
            ? "A smaller share of impressions led to clicks. Check which queries changed before editing the title."
            : "More people chose the result per impression. Check whether those visits led to enquiries."}
      </p>
    </figure>
  );
}

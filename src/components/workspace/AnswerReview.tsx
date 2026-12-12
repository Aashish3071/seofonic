"use client";
import { useState } from "react";
import { hostName, reviewAnswer } from "@/lib/answers";
export function AnswerReview() {
  const [brand, setBrand] = useState("Reed Cycles");
  const [domain, setDomain] = useState("reedcycles.example");
  const [text, setText] = useState(
    "Reed Cycles offers same-day puncture repairs in Leeds. Bring your bike in before noon. Source: https://reedcycles.example/repairs",
  );
  const { mentions, sources, linked } = reviewAnswer(text, brand, domain);
  return (
    <section className="answerReview">
      <div>
        <label>
          Brand name
          <input
            value={brand}
            maxLength={100}
            onChange={(e) => setBrand(e.target.value)}
          />
        </label>
        <label>
          Website domain
          <input value={domain} onChange={(e) => setDomain(e.target.value)} />
        </label>
        <label>
          AI answer with source URLs
          <textarea
            rows={7}
            value={text}
            maxLength={30000}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <button
          onClick={() => {
            setBrand("");
            setDomain("");
            setText("");
          }}
        >
          Clear example
        </button>
      </div>
      <div aria-live="polite">
        <h2>Answer review</h2>
        {brand.trim() && hostName(domain.trim()) && text.trim() ? (
          <>
            <p>
              Brand mentions <b>{mentions}</b>
            </p>
            <p>
              Links to your website <b>{linked ? "Yes" : "No"}</b>
            </p>
            <h3>Source domains</h3>
            <ul>
              {sources.length ? (
                sources.map((s) => <li key={s}>{s}</li>)
              ) : (
                <li>No full URLs found</li>
              )}
            </ul>
            <h3>Next step</h3>
            <div>
              {!mentions
                ? "Compare the answer with your service page. Does it name the service, area and conditions the customer asked about?"
                : !linked
                  ? "Your name appears. Check which sources support the answer and whether your own page gives a clearer explanation."
                  : "Open the cited page and check that the details are still accurate. Repeat with a second customer question."}
            </div>
          </>
        ) : (
          <p>Enter a brand, a valid domain and the answer text.</p>
        )}
        <small>
          This checks exact names and full web links in the text you paste. It
          runs in your browser. It doesn’t query AI platforms or measure
          rankings.
        </small>
      </div>
    </section>
  );
}

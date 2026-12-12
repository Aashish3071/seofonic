"use client";
import { useState } from "react";
import { Bike, Check, Minus, CircleAlert } from "lucide-react";

const examples = {
  answers: {
    title: "AI answer",
    options: ["Answer A", "Answer B"],
    notes: [
      "This example names a different shop. Check whether your repair page specifies a location and turnaround time.",
      "This answer mentions Reed Cycles and includes its own page as a source. Verify the details before relying on it.",
    ],
  },
  audit: {
    title: "Page check",
    options: ["Original", "Revised"],
    notes: [
      "The page has a heading but its title is missing. Add the service and location to the title.",
      "The title now tells riders what the shop does and where to find it. Recheck the page after publishing.",
    ],
  },
  keywords: {
    title: "Search topics",
    options: ["Repairs", "Advice"],
    notes: [
      "Send riders looking for a mechanic to the repairs page. Show prices, opening hours and how to book.",
      "A rider asking for instructions needs a guide. Link to the workshop if the repair gets tricky.",
    ],
  },
  content: {
    title: "Draft review",
    options: ["Draft", "Edited"],
    notes: [
      "“Fast” leaves the reader guessing. Ask the mechanic which jobs qualify and when the bike needs to arrive.",
      "The edit gives riders a deadline and names the repairs. Confirm both details with the workshop before publishing.",
    ],
  },
  competitors: {
    title: "Topic coverage",
    options: ["Local shop", "Cycling guide"],
    notes: [
      "The other shop lists prices. Ask the owner for a current rate sheet before adding a comparison.",
      "The guide covers roadside repairs. A step-by-step article could answer that question and point to the shop for help.",
    ],
  },
  analytics: {
    title: "Search report",
    options: ["Views", "Clicks"],
    notes: [
      "The repairs page appeared most often. Switch to clicks to see which result brought more visitors.",
      "The puncture page earned 60 clicks from 600 views (10%). Review the repairs listing, which earned 36 from 1,200 (3%).",
    ],
  },
  tasks: {
    title: "Review queue",
    options: ["To review", "Approved"],
    notes: [
      "Read the reason for the change before approving it. Try the approved view to see the next step.",
      "Ask the editor to publish the agreed title, then check the public page. This example makes no live changes.",
    ],
  },
};
export type ToolKey = keyof typeof examples;
const searches = [
  ["bike repairs Leeds", "Book a repair"],
  ["puncture fix near me", "Find a shop"],
  ["how to fix a flat", "Learn a skill"],
];
const pages = [
  ["Bike repairs", 1200, 36],
  ["Puncture repair", 600, 60],
  ["Brake service", 400, 20],
] as const;
export function Tour({ tool }: { tool: ToolKey }) {
  const [choice, select] = useState(0);
  const { title, options, notes } = examples[tool];
  const revised = choice === 1;
  return (
    <figure className="tour">
      <figcaption>
        <span>
          <Bike size={23} aria-hidden />
          Reed Cycles
        </span>
        Example
      </figcaption>
      <div className="tourBar">
        <b>{title}</b>
        <div role="group" aria-label={title}>
          {options.map((option, i) => (
            <button
              key={option}
              aria-pressed={choice === i}
              onClick={() => select(i)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <div className="sample">
          {tool === "answers" && (
            <>
              <small>Who fixes punctures in Leeds today?</small>
              <blockquote>
                {revised
                  ? "“Reed Cycles offers same-day repairs for bikes dropped off before noon.”"
                  : "“Park Bikes offers a walk-in service for punctures in Leeds.”"}
              </blockquote>
              <div className="sampleRow">
                Reed Cycles mentions<span>{choice}</span>
              </div>
              <div className="sampleRow">
                Source
                <span>
                  {revised ? "reedcycles.example" : "parkbikes.example"}
                </span>
              </div>
            </>
          )}
          {tool === "audit" && (
            <>
              <small>reedcycles.example/repairs</small>
              <strong>
                {revised ? "Same-day bike repairs in Leeds" : "Untitled page"}
              </strong>
              {["Page title", "Main heading", "Image descriptions"].map(
                (name, i) => (
                  <div className="sampleRow" key={name}>
                    {name}
                    {i === 0 && !revised ? (
                      <span className="missing">
                        <CircleAlert size={17} />
                        Missing
                      </span>
                    ) : (
                      <span>
                        <Check size={17} />
                        Present
                      </span>
                    )}
                  </div>
                ),
              )}
            </>
          )}
          {tool === "keywords" && (
            <>
              <small>Search phrase and customer goal</small>
              {searches.map(([phrase, goal], i) => (
                <div
                  className="sampleRow"
                  data-selected={revised === (i === 2)}
                  key={phrase}
                >
                  {phrase}
                  <span>{goal}</span>
                </div>
              ))}
              <p>
                Suggested page{" "}
                <b>{revised ? "Flat tyre guide" : "Repair services"}</b>
              </p>
            </>
          )}
          {tool === "content" && (
            <>
              <small>Service page excerpt</small>
              <blockquote>
                “
                {revised ? (
                  <>
                    Bring your bike in <mark>before noon</mark> for same-day{" "}
                    <mark>puncture repairs and brake adjustments.</mark>
                  </>
                ) : (
                  <>
                    We provide <mark>fast, reliable repairs</mark> to get you
                    back on the road.
                  </>
                )}
                ”
              </blockquote>
              <p>{revised ? "Ready for a fact check" : "Needs more detail"}</p>
            </>
          )}
          {tool === "competitors" && (
            <table>
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Reed</th>
                  <th>{revised ? "Guide" : "Shop"}</th>
                </tr>
              </thead>
              <tbody>
                {["Opening hours", "Repair prices", "Roadside fixes"].map(
                  (label, i) => (
                    <tr key={label}>
                      <td>{label}</td>
                      {[i === 0, revised ? i === 2 : i !== 2].map((yes, j) => (
                        <td key={j}>
                          {yes ? (
                            <Check size={19} aria-label="Covered" />
                          ) : (
                            <Minus size={19} aria-label="Missing" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          )}
          {tool === "analytics" && (
            <>
              <small>Sample month · {options[choice]} from search</small>
              {pages.map((row) => (
                <div className="barItem" key={row[0]}>
                  <p>
                    {row[0]}
                    <b>{row[choice + 1].toLocaleString("en-US")}</b>
                  </p>
                  <div>
                    <i
                      style={{
                        width:
                          (Number(row[choice + 1]) / (revised ? 60 : 1200)) *
                            100 +
                          "%",
                      }}
                    />
                  </div>
                </div>
              ))}
            </>
          )}
          {tool === "tasks" && (
            <>
              <small>
                {revised ? "Approved by the owner" : "Waiting for the owner"}
              </small>
              <strong>Update the repairs page title</strong>
              <p>The current title leaves out the service and city.</p>
              {[
                "Confirm same-day availability",
                "Approve the new title",
                "Check the published page",
              ].map((text, i) => (
                <div className="sampleRow" key={i}>
                  {text}
                  <span>
                    {i <= choice ? (
                      <Check aria-label="Done" size={18} />
                    ) : (
                      "Open"
                    )}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
        <p className="takeaway">{notes[choice]}</p>
      </div>
    </figure>
  );
}

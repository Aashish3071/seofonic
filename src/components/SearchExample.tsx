"use client";
import { useState } from "react";
import { Bike, Search } from "lucide-react";

export function SearchExample() {
  const [after, setAfter] = useState(true);
  return (
    <figure className="example">
      <figcaption>
        Search example{" "}
        <span role="group" aria-label="Compare listing text">
          {["Before", "After"].map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={after === (label === "After")}
              onClick={() => setAfter(label === "After")}
            >
              {label}
            </button>
          ))}
        </span>
      </figcaption>
      <div className="query">
        <Search size={19} aria-hidden /> bike repairs in Leeds
      </div>
      <div className="shop">
        <Bike size={36} aria-hidden />
        <div>
          Reed Cycles<small>reedcycles.example / repairs</small>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="listing">
          <strong>
            {after ? "Same-day bike repairs in Leeds" : "Our services"}
          </strong>
          <p>
            {after
              ? "Bring your bike in before noon for same-day puncture repairs and brake adjustments. Find us on Park Row."
              : "Welcome to Reed Cycles. Explore our range of services and contact our friendly team for more information."}
          </p>
        </div>
        <p className="editNote">
          {after
            ? "Riders can see what’s available, where to go and when to arrive."
            : "A rider still has to click to find out if this shop offers repairs."}
        </p>
      </div>
    </figure>
  );
}

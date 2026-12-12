"use client";
import { useState } from "react";
import { Printer, Search } from "lucide-react";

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
        <Search size={19} aria-hidden /> wedding invitations in Bath
      </div>
      <div className="shop">
        <Printer size={36} aria-hidden />
        <div>
          Abbey Print<small>abbeyprint.example / weddings</small>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="listing">
          <strong>
            {after
              ? "Same-day wedding invitations in Bath"
              : "Abbey Print | Welcome"}
          </strong>
          <p>
            {after
              ? "Compare paper samples at our Bath shop. Order from 25 invitations and approve a digital proof before we print."
              : "We opened our first print shop in 1998. Read about our history and meet the people behind the business."}
          </p>
        </div>
        <p className="editNote">
          {after
            ? "Couples can check the minimum order and see how to review the design."
            : "The listing leaves couples guessing whether the shop prints invitations."}
        </p>
      </div>
    </figure>
  );
}

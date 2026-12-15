// Facts the privacy policy, terms and contact page share. Change them here.

/** The name of the business that runs the service, as the owner gave it. */
export const LEGAL_NAME = "SEOFonic";

/**
 * Address for questions, privacy requests and complaints.
 * Left empty until the owner confirms one: the pages show a visible
 * placeholder while it is empty, so do not publish them before it is filled.
 */
export const CONTACT_EMAIL = "";

/** The day the current versions of the policy and terms took effect. */
export const EFFECTIVE_DATE = "2026-12-15";

/** Courts named in the terms for disputes. */
export const COURTS_CITY = "New Delhi";

export const effectiveDateLabel = new Date(
  EFFECTIVE_DATE + "T00:00:00Z",
).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

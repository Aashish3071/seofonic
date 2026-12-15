import { HEARD_FROM, JOB_ROLES, TEAM_SIZES, type Profile } from "@/lib/profile";

/**
 * The sign-up questions, shared by registration, first sign-in and the account
 * page. Sign-up leaves out the company website, because adding a website to
 * the workspace asks for it straight after; the account page shows it.
 */
export function ProfileFields({
  values = {},
  website = false,
}: {
  values?: Partial<Profile>;
  website?: boolean;
}) {
  return (
    <>
      <label>
        Your name
        <input
          name="full_name"
          autoComplete="name"
          maxLength={100}
          defaultValue={values.full_name ?? ""}
          required
        />
      </label>
      <label>
        Company name
        <input
          name="company_name"
          autoComplete="organization"
          maxLength={100}
          defaultValue={values.company_name ?? ""}
          required
        />
      </label>
      {website && (
        <label>
          <span>
            Company website <span className="account__optional">optional</span>
          </span>
          <input
            name="company_website"
            placeholder="yourbusiness.com"
            autoCapitalize="none"
            autoComplete="url"
            maxLength={200}
            defaultValue={values.company_website ?? ""}
          />
        </label>
      )}
      <div className="account__pair">
        <label>
          Your role
          <select name="job_role" defaultValue={values.job_role ?? ""} required>
            <option value="" disabled>
              Choose one
            </option>
            {Object.entries(JOB_ROLES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Team size
          <select
            name="team_size"
            defaultValue={values.team_size ?? ""}
            required
          >
            <option value="" disabled>
              Choose one
            </option>
            {Object.entries(TEAM_SIZES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span>
          How did you hear about Seofonic?{" "}
          <span className="account__optional">optional</span>
        </span>
        <select name="heard_from" defaultValue={values.heard_from ?? ""}>
          <option value="">Prefer not to say</option>
          {Object.entries(HEARD_FROM).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

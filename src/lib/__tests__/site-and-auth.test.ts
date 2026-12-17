import { describe, expect, it } from "vitest";
import { onWorkspaceSite } from "@/lib/site";
import { signInErrorKey, signUpErrorKey } from "@/lib/authErrors";

describe("onWorkspaceSite", () => {
  it("matches the workspace's own website, with or without www", () => {
    expect(onWorkspaceSite("stacksgpt.com", "https://www.stacksgpt.com/pricing")).toBe(true);
    expect(onWorkspaceSite("stacksgpt.com", "https://stacksgpt.com/")).toBe(true);
    expect(onWorkspaceSite("www.stacksgpt.com", "https://stacksgpt.com/")).toBe(true);
  });
  it("treats another website as not the workspace's", () => {
    expect(onWorkspaceSite("stacksgpt.com", "https://www.bbc.com/news")).toBe(false);
    expect(onWorkspaceSite("stacksgpt.com", "https://stacksgpt.com.evil.example/")).toBe(false);
    expect(onWorkspaceSite("stacksgpt.com", "not a url")).toBe(false);
  });
});

describe("sign-up and sign-in messages", () => {
  it("says the email couldn't be sent when Supabase refuses to send it", () => {
    expect(signUpErrorKey({ code: "email_address_not_authorized", message: "Email address not authorized" })).toBe("send");
    expect(signUpErrorKey({ code: "over_email_send_rate_limit" })).toBe("send");
    expect(signUpErrorKey({ message: "Error sending confirmation email", status: 500 })).toBe("send");
  });
  it("names an account that already exists", () => {
    expect(signUpErrorKey({ code: "user_already_exists" })).toBe("exists");
  });
  it("keeps the general message for anything else", () => {
    expect(signUpErrorKey({ code: "weak_password", message: "Password is too weak" })).toBe("register");
  });
  it("tells an unconfirmed person to confirm their email", () => {
    expect(signInErrorKey({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe("unconfirmed");
    expect(signInErrorKey({ code: "invalid_credentials" })).toBe("login");
  });
});

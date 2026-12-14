from playwright.sync_api import sync_playwright
import os

# The first account registers a real public website that you are allowed to read.
# Set SF_TEST_SITE_NAME and SF_TEST_SITE_URL in the test process.
site_name = os.environ["SF_TEST_SITE_NAME"]
site_url = os.environ["SF_TEST_SITE_URL"]
users = [
    dict(email=os.environ["SF_TEST_EMAIL_" + i], pw=os.environ["SF_TEST_PASSWORD_" + i])
    for i in ("1", "2")
]
with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"]
    )
    base = "http://127.0.0.1:3100"

    def login(i):
        p = b.new_page(viewport=dict(width=390 if i else 1366, height=940))
        p.set_default_timeout(150000)
        p.on("pageerror", lambda e: print("ERROR", str(e)[:130]))
        p.goto(base + "/app")
        assert p.request.get(base + "/api/workspace").status == 401
        for key, val in [("email", users[i]["email"]), ("password", users[i]["pw"])]:
            p.locator("[name=" + key + "]").fill(val)
        p.get_by_role("button", name="Sign in", exact=True).click()
        p.locator("input[name=name],.dashboard,p[role=alert]").first.wait_for()
        print("login", i, p.url, p.locator("h1").first.inner_text())
        if p.locator("[name=name]").count():
            for name, v in dict(
                name=site_name if not i else "Independent account",
                url=site_url,
                market="Worldwide",
                goal="Generate a website",
            ).items():
                p.locator("[name=" + name + "]").fill(v)
            p.get_by_role("button", name="Create workspace").click()
            p.locator(".dashboard,p[role=alert]").first.wait_for()
        print("onboard", i, p.url, p.locator("h1").first.inner_text())
        if not p.locator(".dashboard").count():
            raise Exception(p.locator("p[role=alert]").first.inner_text())
        assert p.evaluate("document.documentElement.scrollWidth-innerWidth") == 0
        return p

    a = login(0)
    a.get_by_role("button", name="Edit", exact=True).last.click()
    a.locator("main input").first.fill("Create a website preview")
    with a.expect_response("**/api/workspace") as saved:
        a.get_by_text("Confirm detail", exact=True).click()
    assert saved.value.ok
    a.get_by_text("Create a website preview", exact=True).wait_for()
    print("saved profile")
    print("audit", a.locator(".measures").inner_text()[:105])
    a.locator("aside").get_by_text("Keywords", exact=True).first.click(timeout=9000)
    a.locator("input").first.fill("create a website from a google business profile")
    with a.expect_response("**/api/keywords") as res:
        a.locator("main").get_by_text("Score keyword", exact=True).click()
    assert res.value.ok, res.value.status
    wid = res.value.request.headers["x-workspace"]
    a.reload()
    a.locator(".dashboard,.modules").first.wait_for()
    data = a.request.get(base + "/api/workspace").json()
    assert data["businessProfile"][-1]["value"] == "Create a website preview"
    assert data["keywords"] and data["organizationName"] == site_name
    print("saved keyword", len(data["keywords"]))
    c = login(1)
    data = c.request.get(base + "/api/workspace").json()
    assert data["businessProfile"][-1]["value"] == "Generate a website"
    assert not data["keywords"] and data["organizationName"] == "Independent account"
    assert (
        c.request.post(
            base + "/api/keywords",
            headers={"x-workspace": wid},
            data={"keyword": "cross account"},
        ).status
        == 403
    )
    print("cross account denied")
    a.get_by_text("Sign out", exact=True).click()
    a.locator("input[name=email]").wait_for()
    assert a.request.get(base + "/api/workspace").status == 401
    print("signed out")

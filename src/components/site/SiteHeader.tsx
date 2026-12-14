"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { routes } from "./routes";

type MenuLink = {
  href: string;
  title: string;
  desc: string;
  tag?: string;
};

const platform: { step: number; heading: string; links: MenuLink[] }[] = [
  {
    step: 1,
    heading: "Check",
    links: [
      {
        href: routes.websiteAudit,
        title: "Website audit",
        desc: "A score out of 100 for any page",
      },
      {
        href: routes.aiSeo,
        title: "AI SEO",
        desc: "See who AI answers recommend",
      },
    ],
  },
  {
    step: 2,
    heading: "Choose",
    links: [
      {
        href: routes.keywordResearch,
        title: "Keyword research",
        desc: "Score searches by what they’re worth",
      },
      {
        href: routes.competitorResearch,
        title: "Competitor research",
        desc: "Find topics they cover and you don’t",
      },
    ],
  },
  {
    step: 3,
    heading: "Write",
    links: [
      {
        href: routes.contentReview,
        title: "Content review",
        desc: "Drafts scored out of 100",
      },
      {
        href: routes.seoPlanning,
        title: "SEO planning",
        desc: "Every finding becomes a task",
      },
    ],
  },
  {
    step: 4,
    heading: "Measure",
    links: [
      {
        href: routes.searchPerformance,
        title: "Search performance",
        desc: "Clicks for every page you changed",
        tag: "Coming soon",
      },
    ],
  },
];

const solutions: MenuLink[] = [
  {
    href: routes.smallBusinesses,
    title: "Small businesses",
    desc: "Turn visits into enquiries",
  },
  {
    href: routes.marketingTeams,
    title: "Marketing teams",
    desc: "Briefs, reviews and approvals",
  },
  {
    href: routes.agencies,
    title: "Agencies",
    desc: "Changes with evidence, per client",
    tag: "Early access",
  },
  {
    href: routes.seoSpecialists,
    title: "SEO specialists",
    desc: "Scores, gaps and AI sources",
  },
];

const resources: MenuLink[] = [
  { href: routes.blog, title: "Blog", desc: "Plain-English SEO for owners" },
  {
    href: routes.guide,
    title: "30-day SEO guide",
    desc: "One small task a day",
  },
  {
    href: routes.audit,
    title: "Free website audit",
    desc: "No account needed",
  },
];

function MenuItem({ link, current }: { link: MenuLink; current: string }) {
  return (
    <Link
      className="menu__link"
      href={link.href}
      aria-current={current === link.href ? "page" : undefined}
    >
      <span className="menu__title">
        {link.title}
        {link.tag && (
          <>
            {" "}
            <span className="tag tag--soon">{link.tag}</span>
          </>
        )}
      </span>
      <span className="menu__desc">{link.desc}</span>
    </Link>
  );
}

type MenuId = "platform" | "solutions" | "resources";

export function SiteHeader() {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close everything after navigating.
  useEffect(() => {
    setNavOpen(false);
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target as Element).closest(".site-nav__item")) setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menu) {
        navRef.current
          ?.querySelector<HTMLButtonElement>(`[aria-controls="menu-${menu}"]`)
          ?.focus();
        setMenu(null);
      } else if (navOpen) {
        setNavOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1080px)");
    const onResize = () => {
      setNavOpen(false);
      setMenu(null);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [menu, navOpen]);

  const trigger = (id: MenuId, label: string) => (
    <button
      className="site-nav__trigger"
      type="button"
      aria-expanded={menu === id}
      aria-controls={`menu-${id}`}
      onClick={() => setMenu(menu === id ? null : id)}
    >
      {label}
    </button>
  );

  return (
    <header className="site-header" data-nav-open={navOpen || undefined}>
      <div className="container site-header__inner">
        <Logo />

        <button
          ref={toggleRef}
          className="nav-toggle"
          type="button"
          aria-expanded={navOpen}
          aria-controls="site-nav"
          onClick={() => {
            setNavOpen(!navOpen);
            setMenu(null);
          }}
        >
          <span className="nav-toggle__bars" aria-hidden="true" />
          <span className="nav-toggle__label">Menu</span>
        </button>

        <nav className="site-nav" id="site-nav" aria-label="Main" ref={navRef}>
          <ul className="site-nav__list">
            <li className="site-nav__item">
              {trigger("platform", "Platform")}
              <div className="menu menu--wide" id="menu-platform">
                <div className="menu__grid menu__grid--4">
                  {platform.map((group) => (
                    <div className="menu__group" key={group.heading}>
                      <p className="menu__heading">
                        <span className="menu__step">{group.step}</span>{" "}
                        {group.heading}
                      </p>
                      {group.links.map((link) => (
                        <MenuItem
                          key={link.title}
                          link={link}
                          current={pathname}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </li>
            <li className="site-nav__item">
              {trigger("solutions", "Solutions")}
              <div className="menu" id="menu-solutions">
                {solutions.map((link) => (
                  <MenuItem key={link.title} link={link} current={pathname} />
                ))}
              </div>
            </li>
            <li className="site-nav__item">
              {trigger("resources", "Resources")}
              <div className="menu" id="menu-resources">
                {resources.map((link) => (
                  <MenuItem key={link.title} link={link} current={pathname} />
                ))}
              </div>
            </li>
            <li className="site-nav__item">
              <Link
                className="site-nav__link"
                href={routes.pricing}
                aria-current={pathname === routes.pricing ? "page" : undefined}
              >
                Pricing
              </Link>
            </li>
          </ul>
          <div className="site-nav__actions">
            <Link className="site-nav__link" href={routes.workspace}>
              Try the workspace
            </Link>
            <Link className="btn btn--primary btn--sm" href={routes.audit}>
              Check my website
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

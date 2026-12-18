import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LandingPage } from "./landing-page";

describe("LandingPage", () => {
  it("exposes_create_account_link_to_register", () => {
    const markup = renderToStaticMarkup(<LandingPage />);

    expect(markup).toContain('href="/register"');
    expect(markup).toContain("Create account");
  });

  it("exposes_top_right_login_link_to_login", () => {
    const markup = renderToStaticMarkup(<LandingPage />);

    expect(markup).toContain("<header");
    expect(markup).toContain('aria-label="Public navigation"');
    expect(markup).toContain('href="/login"');
    expect(markup).toContain("Log in");
  });

  it("preserves_design_system_landmarks", () => {
    const markup = renderToStaticMarkup(<LandingPage />);

    expect(markup).toContain("<header");
    expect(markup).toContain('id="landing-hero-title"');
    expect(markup).toContain('id="how-it-works-title"');
    expect(markup).toContain("<footer");
    expect(markup).toContain("focus-visible:outline");
  });
});

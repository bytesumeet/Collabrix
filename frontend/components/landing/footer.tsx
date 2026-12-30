"use client";

import { RiGithubLine } from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import { FadeUp } from "@/components/landing/motion-primitives";

const PRODUCT_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Product Preview", href: "#about" },
];

const NAVIGATION_LINKS = [
  { label: "Home", href: "#" },
  { label: "About", href: "#about" },
  { label: "Get Started", href: "/sign-up" },
];

export function Footer() {
  return (
    <footer className="bg-background py-12 sm:py-16">
      <FadeUp className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-6">
            <a
              href="#"
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CollabrixLogo />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              A focused project management and team collaboration workspace
              designed to keep projects, tasks, and teammates moving forward.
            </p>
          </div>

          {/* Product Links */}
          <div className="md:col-span-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div className="md:col-span-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {NAVIGATION_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Collabrix on GitHub (placeholder link)"
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RiGithubLine className="size-4" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border/60 pt-8 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>&copy; 2026 Collabrix. All rights reserved.</p>
          <p className="font-mono">Built for collaborative teams</p>
        </div>
      </FadeUp>
    </footer>
  );
}

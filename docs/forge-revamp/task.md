# Forge revamp: task checklist

Legend: [ ] todo · [/] in progress · [x] done

## 0. Safety
- [x] Snapshot `../portfolio-snapshots/2026-10-28-before-forge.tar.gz` + protected-file checksums

## 1. REA (motion specifics)
- [x] Forge motion code: gate, hero, manifesto, stepper, statement, services, ordinary, panels, footer CTA, menu, CTA hover, page transition, Lenis
- [x] Runtime captures: menu open, CTA hover, page transition, gate typing

## 2. Studio renders
- [x] Render harness (static server + three + path tracer + puppeteer)
- [x] Studio set (floor, lights, haze) + models (MacBook, phone detail pass, cipher wheel, chip, glass panels, paper)
- [x] Stills (manifesto, 4 stepper, statement, 5 projects, experience, 2 panels, footer rear, contact hero)
- [x] Hero sequence (desktop + phone) + depth map
- [x] Encode AVIF/WebP to `public/studio/`

## 3. Front end
- [x] Geist font, tokens, forge.css (dark + light)
- [x] Gate, Header, Menu, PageTransition, Cta, SplitTitle
- [x] HeroSequence (+ frame-sequence.ts test, depth light)
- [x] Manifesto + Marquee
- [x] Stepper (security_N)
- [x] Statement (+ char-fill.ts test)
- [x] ProjectStack
- [x] SurfaceSection (Attack / Surface) + SurfaceMap restyle
- [x] ExperienceCards
- [x] LinkPanels, FooterCta, Footer (probe + theme switches, credits)
- [x] Home page wiring
- [x] /contact page (mailto form, cards, vCard)
- [x] /projects/<slug> build page
- [x] /specs + 404 restyle
- [x] NetLayer palette / plain sections only
- [x] Delete retired components, tests and deps

## 4. Verify
- [x] npm test, tsc, lint, build
- [x] Headless probes: 1440×900, 1440×790, 390×844, reduced motion, no-JS, light theme
- [x] 0 CSP violations, 0 errors, frame times, first-screen bytes
- [x] Protected files byte-identical
- [ ] impeccable detect + Web Interface Guidelines

## 5. Docs
- [x] README, DESIGN.md, PRODUCT.md, CREDITS.md, SECURITY.md, BACKEND.md (settings keys)

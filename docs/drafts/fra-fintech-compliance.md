# DRAFT — Insight: Egypt's FRA fintech rules

> **Status:** draft for review, not on the site yet.
> **Category:** Security · **Reading time:** 5 min · **Related services:** Cybersecurity & Data Protection, Managed IT
> **Slug:** `fra-fintech-compliance-egypt`
> **Cover:** `public/brand/fra-fintech-cover.png` (shown at the end of this file)
> **Excerpt (card text):** Law 5 of 2022 and the FRA's 2023 decrees cover most of what an Egyptian non-bank fintech does. Here's what the FRA expects from your technology, where companies usually fall short, and how Charge+ gets you compliant and audit-ready.

---

# FRA compliance for fintech in Egypt: what your technology has to prove

If your company offers consumer finance, microfinance, leasing, factoring, insurance or brokerage through an app or a digital platform, the **Financial Regulatory Authority (FRA)** regulates you, and most of what it checks sits with IT. That covers how your systems are built and secured, where your data lives, and whether you can prove all of it on the day an inspector asks.

That's the work we do for regulated companies in Egypt. Here's the short version of the rules, followed by how we get you compliant and keep you there.

## The rules in brief

Banks, payment providers and wallets answer to the Central Bank of Egypt. **Non-bank financial companies answer to the FRA**, under **FinTech Law No. 5 of 2022** and three decrees from 2023:

- **Decree 139:** technology infrastructure, information security and IT governance. This is the one your IT team lives with.
- **Decree 140:** digital identity (eKYC with biometrics and liveness checks), digital contracts and digital records.
- **Decree 141:** the register of approved outsourcing providers.

Two more laws apply on top:
- **The Personal Data Protection Law (No. 151 of 2020).** Its one-year grace period has now ended, and it applies to FRA-regulated companies in full.
- **The Anti-Money Laundering Law (No. 80 of 2002).**

## What Decree 139 asks of you, at a glance

- **A technical baseline:**
  - high availability and disaster recovery for your servers;
  - a firewall **and** a web application firewall;
  - endpoint protection and detection;
  - an encrypted database and hardened configurations;
  - a penetration test **before** go-live;
  - system, security and transaction logs kept for **five years**;
  - customer data hosted **inside Egypt**.
- **Notifying the FRA:** immediately after a security incident, and within 30 days if your data centre moves.
- **Board-level governance:** board-approved IT, risk and cybersecurity strategies, board oversight of each, and at least one board member with technology experience.
- **Managed IT processes:** incidents, changes, configuration, suppliers and continuity, each with an owner and records.
- **Risk and cybersecurity frameworks:** both closely follow NIST. You identify, protect, detect, respond and recover, and assess and authorise each system.

## Where companies usually fall short

- They assume **the cloud provider covers security.** Its certificates cover its data centre, not your application.
- **There's no WAF and no central log platform,** and five-year log retention exists only on paper.
- **The penetration test is "planned for after go-live".**
- **Board governance is missing:** no approved strategies, no committees.
- **The evidence is scattered across email,** so proving compliance takes weeks.

## How Charge+ gets you compliant, and keeps you there

We handle the technology side of FRA compliance from start to finish, so your compliance officer can focus on the regulator.

### 1. Assess: know exactly where you stand
We review your environment against **our own FRA checklist**, item by item. It covers the technical baseline, governance, IT service management, technology risk and cybersecurity, plus the parts of Decree 140 and the data protection law that touch IT. You get:
- a scored result for each area;
- evidence notes for every item;
- a prioritised fix plan that puts what an inspector will look at first at the top.

### 2. Fix: close the gaps
Our engineers put the missing controls in place:
- a web application firewall;
- endpoint detection and response;
- configurations hardened to the CIS Benchmarks;
- encryption, network segmentation and MFA;
- a central log platform sized for five-year retention;
- tested backups and disaster recovery;
- a coordinated penetration test.

For governance, we draft your IT, risk and cybersecurity strategies, policies and committee terms of reference, ready for your board to approve.

### 3. Run: stay compliant every day
Compliance slips the moment nobody owns it. Under our **Core+, Advance+ or Prime+** managed IT plans, we run your IT and security day to day:
- patching and monitoring;
- incident handling, with **P1 response times written into the SLA**;
- change control;
- scheduled on-site visits;
- reviews of your suppliers and controls.

### 4. Prove: be ready on inspection day
Every plan includes **DPRS, our client portal.** It keeps a live inventory of every device, every ticket and every visit report, with dates and the names of the engineers involved. When the FRA asks for evidence, you open the portal instead of searching through email.

> Compliance isn't a document you write once. It's evidence you produce every day. We make sure the evidence is already there.

**Preparing for an FRA licence, renewal or inspection?** [Book a free compliance readiness assessment →](/contact)

*This article is general guidance on the technology requirements, not legal advice. For licensing questions, work with your legal counsel and the FRA. We're happy to work alongside them.*

---

## Notes for Osama (not part of the article)

- **Please check before publishing:** decree numbers and scope come from law-firm summaries (Baker McKenzie, Al Tamimi, Chambers Fintech 2026), not the official Arabic texts. If the team has the texts, a quick check of the decree descriptions would be worthwhile, especially Decree 140's biometric factor list, which I kept general on purpose.
- **Built using the Compliance Checklist _227 VER 1.1** (Decree 139 structure: baseline, governance, ITSM, TRM, CSM). The article uses only the generic requirement names. No client, cloud provider or vendor names and no assessment results are included. The "gaps" section describes patterns in general terms.
- **Please check:** the 5-year log retention and the 30-day data-centre notification come from the checklist's baseline items. Make sure they match your reading of the decree text.
- **QuantaCrypto / PQC Armor** is left out because the partnership isn't final. It could be a one-line "post-quantum readiness" mention later.
- **Assessment CTA** points to /contact. It could point to the assessment page instead if that's the better route.
- After approval: Arabic translation, then a seed script (`npm run seed:fra-fintech`) on the same pattern as care-visit, then deploy to staging.

![Cover](../../public/brand/fra-fintech-cover.png)

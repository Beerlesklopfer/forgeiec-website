---
title: "Looking back to May 2026: matiec → matiec++ → rustly as the planned evolution path"
date: 2026-05-14
summary: "The plan of May 2026, since superseded: matiec, matiec++ and rustly in that order. Today an own compiler core translates to C++; matiec is no longer used."
components: [studio]
---

{{< components "studio" >}}

{{< callout type="note" title="Addendum October 2026, extended December 2026" >}}
matiec has been replaced and is no longer used in ForgeIEC. ForgeIEC
translates ST into C++ with an own core that also handles the
object-oriented extensions (METHOD, INTERFACE, EXTENDS). The post
below reflects the plan of May 2026; the order matiec → matiec++ →
rustly described there did not happen that way.
{{< /callout >}}
<!-- ENTWURF: Whether a Rust+LLVM migration ("rustly"/"rusty") is still planned is open (audit W-16). The post stays as a historical record. -->

## What it's about

ForgeIEC's codegen layer is not tied to a single compiler. We
separate the **language specification** (IEC 61131-3) from
the **implementation** (which compiler turns ST into machine
code) by design. The consequence: we can swap the compiler
backend without anything changing from the user's point of
view.

We use that pragmatically — not as an academic exercise. The
order is:

1. **matiec** — the established ST→C pipeline from the Beremiz
   universe. In May 2026 the default for every new ForgeIEC project.
   Documented per-construct in the new
   [IEC reference](/en/reference/iec61131-3/), including the
   known quirks.
2. **matiec++** — the C++ variant currently in preparation.
   Generates C++ instead of C, addressing several pain points
   of today's variant (cleaner type checks, better diagnostic
   messages, better generic handling). Plan documented in the
   internal codegen-v1 spec; sprint sequence a → a.5 → b → c
   → d → e → f.
3. **rustly** — pre-1.0 IEC compiler in Rust + LLVM. The
   strategic destination. Provides online change as a
   differentiator (matiec / matiec++ can't do that
   structurally), delivers modern diagnostic messages, and is
   the foundation for everything we want to do at compile
   time in the future (property checks, liveness analysis,
   formal verification).

**Exactly this order will be the evolution.** We don't migrate
up and down between backends; we walk along a monotonically
growing maturity chain.

## Why three backends?

Because none alone meets all three requirements:

| Requirement | matiec | matiec++ | rustly |
|---|---|---|---|
| Battle-tested in production | ✓ | (in development) | (pre-1.0) |
| IEC 61131-3 standard conformance | ✓ | ✓ | ✓ |
| Clean diagnostic messages | ✗ | (improved) | ✓ |
| Online change | ✗ | ✗ | ✓ |
| Property checks at compile | ✗ | (planned) | ✓ |
| Implementation language | C | C++ | Rust + LLVM |

The plan in May 2026: matiec first, then matiec++, rustly in
2-3 years — without the user's ST source having to change. **ST
is the interface**; the compiler is interchangeable.

## What does that mean in practice?

- **Libraries become backend-aware**. The upcoming
  [library system](/en/help/library/) (`.forge_lib` file format, in planning)
  carries a backend marker per POU. A library can ship matiec,
  matiec++ and rustly implementations side-by-side; the
  consuming project picks what it needs.
- **The IEC reference is written compiler-agnostically** and
  documents matiec-specific quirks in a separate
  `matiec conformance` section per construct page. As matiec++
  and rustly land, additional conformance sections appear —
  the spec sections don't change.
- **The LLM auto-fix blocks (`llm_signals[]`)** are also
  per-backend annotated. A `where: matiec` signal doesn't fire
  when the project compiles on rustly.

## What's coming next

- Systematically build the existing matiec quirks into the
  IEC reference (already running — nine patterns documented,
  more on the way).
- Integrate the matiec++ backend as its own codegen layer in
  the editor. Sprint sequence is internal.
- Kick off the rustly evaluation as a third stream — captured
  in the memory entry `project_rusty_evaluation`.

Three backends were meant as a calm migration strategy, not an
adventure. The principle held — ST is the interface, the compiler
is interchangeable — only the path looked different: today an
own compiler core translates to C++.

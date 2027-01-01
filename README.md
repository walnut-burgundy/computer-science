# ComputerScience

ComputerScience is an experimental architectural-planning project between semantic specification and concrete execution. It is intended to help choose and compose implementations using target facts, calculations, measurements, constraints, and programmer preferences, then leave behind an explicit plan that ordinary target-specific compilation can follow.

This repository currently contains these related kinds of material:

- [Booting the MIRO A1 and the original Google Pixel](notes/miro-a1-pixel-boot.md) asks which services must start before the first keystroke, file open or tilt reading. See the [hardware specifications](miro-profiles/a1-pixel-hardware.tsv) and [A1 and C67 measurements](miro-profiles/). The [display experiment](notes/miro-a1-display-costs.md) measures the memory and copying costs of keeping one owner across program switches.
- top-level subject and hardware references, presently including Android input, GPU, analytic-combinatorics, and electronics; CPU/ISA catalogs follow the same top-level reference convention when added;
- the nested [`architecture-search/`](architecture-search/) area for the experimental planner, its evidence model, and end-to-end examples;
- a deliberately small executable [`gpu-renderer-contract/`](gpu-renderer-contract/) lab which turns renderer/backend failure modes into dependency-free contract tests.
- the executable [MC-01 reading-source audit](integer-multiplication/workloads/reading/README.md), which validates bibliography identities, source trails and explicit reading/access gaps for mathematical multiplication workloads.
- [Signed gaps](signed-gaps/README.md) detects changes of preference along a sampled path and shows how endpoint checks can miss them in a recorded Pythia experiment.
- [When does alternating two Pauli rays help?](architecture-search/calculations/pauli-ray-interleaving.md) uses a runnable example to find where the critical path switches between two pixels.

The top-level catalogs are intentionally not being moved merely to make the tree look uniform. Several were requested as independently browsable references. The `architecture-search/` directory is the boundary for the planner experiment.

## Current status

The repository is currently in the design, cataloging, and evidence-gathering stage. The architecture-search planner remains prose/design work. The executable `gpu-renderer-contract/` lab checks host/GPU boundary invariants, and the MC-01 audit checks recorded source provenance. Neither is an executable component schema, observation store, SURFER selection trace, planner, constraint solver, autotuner, or ComputerScience compiler. Catalog entries and proposed directory structure do not count as implementations.

Relevant implementations exist in neighboring repositories: the [Idriç compiler](https://github.com/isomorphisms/Idric), the [Idris-to-GLSL ES backend](https://github.com/isomorphisms/idris-shader-backend), and the existing [CPU-only Java SURFER app](https://github.com/isomorphisms/algebraic-variety-explorer-mobile). They are implementation evidence and possible lowering machinery, not an implemented ComputerScience planner.

The first intended vertical slice is SURFER. IB/eyebrowser is the committed second slice and will be developed on a separate branch so it can test process composition, renderer choice, data movement, and resource policy without diluting the SURFER lowering trace. Field Mouse remains a possible later trial until its interface and acceptance criteria are specified.

## Source discipline

- Separate semantic operations from algorithm variants and platform primitives.
- Keep provenance, assumptions, uncertainty, target/ABI facts, and failure observations.
- Do not infer an installed ABI or usable instruction set from a processor name alone.
- Treat LLM output as a proposal unless it is supported by checkable evidence.
- Record selected and rejected alternatives so a result can be inspected and replayed.
- Prefer small programs with explicit inputs and outputs; use shell or Grease composition unless evidence justifies fusion or a long-lived process.

The reconciled design rationale is in [`notes/architectural-compilation.md`](notes/architectural-compilation.md).

[`notes/canonical-local-directions.md`](notes/canonical-local-directions.md) records a small mathematical-architecture pattern used by the holomorphic explorer: a declared function space and local linear datum determine a minimum-norm Riesz direction before any worker, GPU, or visual policy chooses how to evaluate or schedule it.


## Compiler implementation comparison reference

[`notes/compiler-implementation-comparisons.md`](notes/compiler-implementation-comparisons.md) points to the ICK `inspiration` comparison of GCC with Clang/LLVM and a range of smaller or differently structured C compilers. Revisit it when CPU, ARM/Thumb, or GPU architecture-search work needs evidence about frontend/backend seams, IR shape, retargeting cost, inlining, compact bit operations, or memory-copy lowering.

## Floating-point semantic references

[The floating-point contract](floating-point/semantics.md) separates F16/F32 value width, arithmetic implementation, Arm calling conventions, scalar/vector execution, and GPU precision. [Numeric types as maps](notes/numeric-types-as-maps.md) keeps conversion, rounding, arithmetic, accumulation, and lowering choices explicit. The [August 2026 work log](floating-point/work-log.md) records historical shader work, not current qualification.

## Integer-multiplication research source

[OpenAI's 2026 *Integer multiplication below n log n* preprint](integer-multiplication/openai-2026/README.md) is archived with its original PDF and license. The accompanying note separates the stated fixed-tape asymptotic theorem from paper-to-code verification and practical backend measurements; no implementation or proof verification is claimed here.

## Where lowering choices happen

[The lowering decision atlas](notes/lowering-decision-atlas.md) maps source semantics through architectural choices, Idriç, direct DEX, ART, native execution and English Major C. Its purpose is to identify the **exact decision owner, source edit or control, alternatives, and observable evidence**, not to claim that a planner or optimizer has been implemented.

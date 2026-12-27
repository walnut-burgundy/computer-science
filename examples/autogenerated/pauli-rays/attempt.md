# Interleaving two Pauli rays

## Purpose and intended behavior

Compare two orders of issue for the 168 scalar additions that accumulate
two visible pixels. Vary the times at which complete RGB contributions
become available. Check both a win and a tie for interleaving, and find
out whether the mean interval alone decides the result. The target is a
host calculation, separate from Pauli's Android renderer.

## Type-system sketch

Use `Number` for cycle counts and depth indices. A request names one of
two rays and consumes its next depth. A clock records the next free issue cycle and the
earliest legal start on each ray. Each step takes the maximum of a release
time and these two constraints. Carry the resulting clock through a list
of requests. Each ray must visit depths 0 through 27 exactly once, in
order, and every request needs a release time. Reject malformed traces.
Only the report and failed checks need I/O. A failed check must exit
unsuccessfully.

## Idriç attempt

Built [Rays.idric](Rays.idric) with [Idriç 5601ad395](https://github.com/isomorphisms/Idric/commit/5601ad395c852602f680c953903ddfb019b6ae7f)
from [artifact 16813738491](https://github.com/isomorphisms/Idric/actions/runs/49402284305/artifacts/16813738491)
on Debian 13 x86-64 with Chez Scheme 10.4.1. The inner tar SHA-256 is
`c229f27f18fa6748254fda8b12cc99a37f7ce63dbe2552c5f6d9a2ff24fef4c6`.
From this directory, pass the compiler
`-Werror --build-dir <absolute-build-directory> -o rays Rays.idric`.
Run `exec/rays` inside that build directory as a separate process.

## Result and evidence boundary

Compilation and the executable both returned 0. The output was

```text
gaps | blocked | alternate adds | alternate production and adds
gap 2 | 223 | 169 | 115
gap 3 | 223 | 197 | 170
gap 4 | 225 | 225 | 225
gap 6 | 335 | 335 | 335
6 then 2 | 279 | 279 | 225
2 then 6 | 225 | 225 | 225
PASS paths, offsets, individual depths and malformed traces
```

The stepwise scheduler and the [max-plus path formulas](../../../architecture-search/calculations/pauli-ray-interleaving.md)
agree on these traces. The program also varies the second ray's delay
from 0 through 120 and delays each depth of the first ray separately.
It rejects a 29/27 split and both missing and surplus contributions.

Two temporary copies built successfully and exited 1 on the first row.
One shortened the first ray's dependence to three cycles. The other
quietly reordered production in the additions-only comparison.

A schedule calculation cannot establish pixel equivalence, emitted
instructions or elapsed time on a device.

## Fallback and language work

The first build succeeded. No fallback or language change was needed.

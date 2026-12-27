# Calculations

Calculations derive comparable estimates before expensive measurement or search.

Useful calculations may cover operation counts, memory footprint, data movement, bandwidth, latency, code size, numerical error, and crossover points. They must state their assumptions and provenance. When an input is uncertain, preserve a range or interval instead of manufacturing a precise score.

Derived summaries should be reproducible from their inputs. A calculation can rule out an impossible candidate or identify what must be measured next; it should not disguise an unmeasured constant as fact.

## Worked estimates

- [When does alternating two Pauli rays help?](pauli-ray-interleaving.md) uses max-plus geometry to separate the effect of reordering additions from that of producing samples earlier.
- [Pauli and Wegert rotation](pauli-wegert-rotation-cost.md) estimates arithmetic for the October camera and compares alternative ways to rotate a ray.

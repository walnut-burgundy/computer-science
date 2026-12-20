# Signed gaps on a sampled path

The [Geiger experiment](https://github.com/walnut-burgundy/computer-science/issues/88)
shows how a comparison can reverse twice even when the endpoints favor the
same answer. The [Ithon module](signed_gaps.pi) takes the ordered differences
between two scores. Positive favors the first choice. Supply one path and one
comparison at a time.

```pi
from signed_gaps import validate_path, change_brackets, sign_changes, returns_to_start

fractions ← [0.0, 0.25, 1.0]
gaps ← [2.443, -0.457, 0.184]
validate_path(fractions, gaps)
brackets ∈ list[tuple[int, int]] ← change_brackets(gaps, 0.0)  # [(0, 1), (1, 2)]
changes ∈ int ← sign_changes(gaps, 0.0)                       # 2
returned ∈ bool ← returns_to_start(gaps, 0.0)                 # True
```

All paths need at least one finite gap. If coordinates are available,
`validate_path` checks that they are finite, strictly increasing and paired
one to one with the gaps. A caller that expects a specific grid must also
check which rows are present.

The tolerance is finite, nonnegative and in the units of the gap. Values
in the closed interval from minus tolerance to plus tolerance count as ties.
Each bracket gives the zero-based indices of consecutive strict observations
of opposite sign, skipping any intervening ties. The count is the number of
such brackets. A return requires strictly matching endpoint signs and at
least one opposite interior observation. No continuity is assumed. The
brackets alone establish neither a zero nor the number of unseen changes.

## Replay

Run [check_signed_gaps.pi](check_signed_gaps.pi) with the
[checked Ithon frontend](https://github.com/dilapidated-shed/ithon/tree/74ab6d6044b07b76a910978437a34a6b5ac6acda).
The test locates the fixture alongside its own source.
[geiger-10b.tsv](geiger-10b.tsv) retains the first two columns of
[Gym’s grid](https://github.com/fuego-ironworks/gym/blob/9b94840eede24ede92c8b917c95f4eb1e44f86ea/cases/history-of-education/geiger/results/grid.tsv)
in order, without rounding. In the eight-record Pythia-14M-deduped run
(seed 7, probe 10b), the score is the log probability of 5.5% minus that of
15.5%, with terminators. Fractions locate constructed weights on the line
from step 128 to step 129.

| Samples inspected | Tolerance in nats | Brackets in step fractions |
| --- | ---: | --- |
| Both endpoints | 0 | None |
| Endpoints and midpoint | 0 | [0, 0.5], [0.5, 1] |
| 11 by bisection | 0 | [0.15625, 0.1875], [0.84375, 0.875] |
| All 33 | 0 | [0.15625, 0.1875], [0.84375, 0.875] |
| All 33 | 0.05 | [0.15625, 0.21875], [0.8125, 0.90625] |
| All 33 | 0.2 | [0.15625, 0.21875] |

The test starts with both endpoints and the midpoint, then bisects only
opposite-sign intervals on the recorded grid. It accesses 11 distinct
values to recover the same brackets as the full sweep here. The control
`[1, -1, 1, 1, 1]` hides both changes from that procedure. This replay
uses stored values and measures no model runtime. The
[original results](https://github.com/fuego-ironworks/gym/blob/9b94840eede24ede92c8b917c95f4eb1e44f86ea/cases/history-of-education/geiger/RESULTS.md)
also report identical greedy prefixes at all 33 points. A ranking change
alone cannot establish that the generated answer changed.

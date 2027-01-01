# What does one display owner cost on a small phone?

On the virtual ARM display, the first program needs **one extra 3.52 MiB frame**
to keep the display in PID 1. That cost stays. Visiting Home and the other two
programs used to leave three more complete frames in memory. Releasing their
pixels saves **10.55 MiB** after a round trip. A one-second delay lets quick
returns reuse the pages. Longer absences incur a fresh allocation on redraw.

Copying the three changing bands cut the transfer for a warm pose by
**73.28%**. The saving was **20.52%** across a tour that included typing
and file navigation. Those programs still submit complete images.
The [A1 boot question](miro-a1-pixel-boot.md) remains open on hardware.

## Which bytes are live?

In the [earlier design](https://github.com/fuego-ironworks/cheap-phone-os/tree/e30650299a01bc1fe0c79e311e83fb9538c1c64d/instruments/accelerometer),
Accelerometer and Files started together. Only the active renderer needed the
pair of display buffers. It drew directly into the back buffer, released its
display on hide and reacquired it on return. Idle Files did not imply a second
pair. The [centralized design](https://github.com/fuego-ironworks/cheap-phone-os/tree/8f8231e1507a73ffca0792b8cc9109a33edec860/instruments/accelerometer)
starts just the selected process and keeps the same two KMS buffers across
switches. Each new renderer, including Home, gets a separate memory file.
The renderer draws into that file and waits for PID 1 to copy and acknowledge
the frame. Only PID 1 calls KMS. The old front buffer remains available during
the handoff.

The virtual driver returned **2,880 bytes per row and 3,686,400 bytes per
buffer**, independently for both slots. In general use the two reported
allocation sizes. Each must be at least its pitch times height. A copy touches
only 720 four-byte pixels per row, regardless of padding.

| State at 720 × 1280 | KMS allocation, bytes | Resident shared pages (4 KiB) | Accounted bytes |
| --- | ---: | ---: | ---: |
| Direct drawing, one active pair at the same pitch (calculation) | 7,372,800 | 0 | 7,372,800 |
| First program has drawn | 7,372,800 | 901 | 11,063,296 |
| Four renderers have drawn, keep hidden pixels | 7,372,800 | 3,604 | 22,134,784 |
| Four renderers have drawn, release hidden pixels | 7,372,800 | 904 | 11,075,584 |

A file is 3,686,404 bytes long. Its two shared mappings refer to the same
pages. The guest measured zero resident pages on creation before publishing
readiness. A fully drawn frame occupies 900 pages of pixels and one more
page for the readiness word in the new layout. The owner samples each file
once with `mincore`. These sums combine KMS allocation sizes with resident
shared pages. They exclude scanout hardware, host copies, kernel metadata,
pipes, executable code, app state and page tables. They are neither process
RSS nor a bound on transient memory during a handoff.

The [renderer](https://github.com/fuego-ironworks/cheap-phone-os/blob/8d07f58111bb71d4d678983b74655220801e7da9/instruments/accelerometer/sys.c)
handles hide after its request completes. It can safely punch out the pixel
prefix, retaining the ready flag, file length, mapping, process and draft or
directory state. A failed punch leaves the old backing available. A delayed
writer may temporarily overlap its successor. Exit and reaping release the
two mappings. Losing the display releases both KMS buffers and requires
new full images when it reopens.

## What crosses the ownership boundary?

Each submission uses a 16-byte request and a four-byte reply. No pixels travel
through those pipes. A complete copy reads 3,686,400 bytes and writes as many
again. The table counts **payload**, once, and excludes painting the source,
display refresh, cache effects, driver traffic and virtual GPU transfers.

| Workload | Full copy, bytes | Bounded path, bytes | Reduction |
| --- | ---: | ---: | ---: |
| First or second accepted pose after a reset | 3,686,400 | 3,686,400 | 0% |
| Subsequent changed pose | 3,686,400 | 984,960 | 73.28% |
| Same compact reading, newer timestamp | 0 | 0 | — |
| Expiry | 3,686,400 | 0 | 100% of copy |
| 256 forced draws including both initial frames | 943,718,400 | 257,552,640 | 72.71% |
| 25 commits in the mixed guest sequence | 92,160,000 | 73,249,920 | 20.52% |

All three changing regions are 720 × 114. Their first rows are 512, 768
and 1024 in the [pinned layout](https://github.com/fuego-ironworks/cheap-phone-os/blob/62b7a8cf8b477de71d8c90e7fdd619ba9d42d49d/instruments/accelerometer/prepare.py).
A single renderer file can reuse its title on the second pose. The owner
must first populate **both** alternating KMS slots. The [copy loop](https://github.com/fuego-ironworks/cheap-phone-os/blob/62b7a8cf8b477de71d8c90e7fdd619ba9d42d49d/instruments/accelerometer/transfer.h)
then replaces all three bands, even when only one axis changed since the
previous frame. The back buffer can be two frames old. Changing focus,
clearing or losing KMS cancels reuse. Revalidate the bounds if the layout
changes.

The owner rejects a superseded view or an already expired sample before
copying and checks age again before presenting. An expiry now requests a
direct background fill. That still writes one destination frame and avoids
painting and rereading a blank source. The ordinary replay has just two
poses before expiry and a fresh start on recovery. It would never exercise
a third consecutive pose.

The sensor fixture permits a read every 5 ms. The application also waits
after processing. Identical encoded readings renew freshness without drawing.
FastChat, Files and Home draw on activation and changes, coalescing queued
input. Their complete images still cost a full copy. The probe showed nine
pose commits across eight half-second source intervals and 16 more commits
for navigation (7 Home, 2 FastChat, 6 Files, 1 returning pose). Thus only
seven of 25 transfers can shrink. There is no fixed submission rate equal to
the screen refresh rate.

For a hypothetical 60 **changed**, warm poses per second at the tested
geometry, the extra copies move 221.184 MB/s of payload with full frames
or 59.098 MB/s with bands. Counting both logical reads and writes gives
442.368 or 118.195 MB/s. The calculations leave actual DRAM traffic and
sustainable throughput on the phone unknown.

## Five boot configurations on one runner

[The measured run](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53211596106/job/164781463313)
used [one revision](https://github.com/fuego-ironworks/cheap-phone-os/tree/62b7a8cf8b477de71d8c90e7fdd619ba9d42d49d/instruments/accelerometer)
and one ramdisk in five fresh QEMU ARM boots, in the order below. The
four controls vary the owner copy and hidden page policy independently.
The last boot uses the selected policy. Each boot acquired KMS once.
[Per-frame results](miro-a1-display-frames.tsv) include the individual times.

| Probe | Warm copy median, ms | Quick return median, ms | Slowest of six switches, ms | Shared pages at frame 25 | After idle |
| --- | ---: | ---: | ---: | ---: | ---: |
| full-keep | 2.92 | 7.28 | 23.43 | 3,604 | 3,604 |
| bands-drop | 0.83 | 16.68 | 28.47 | 904 | 904 |
| bands-keep | 0.82 | 7.83 | 24.10 | 3,604 | 3,604 |
| full-drop | 2.92 | 16.39 | 28.53 | 904 | 904 |
| bands-idle | 0.84 | 7.24 | 23.19 | 3,604 | 904 |

“Full” and “bands” select the copy policy. “Keep” retains all hidden
pages, “drop” releases them on hide and “idle” waits one second.

Warm copies are frames 3–9. A switch starts at PID 1 focus entry and ends
after its blocking KMS call. It excludes prior input recognition, the reply
and the time until the panel lights. Of six switches, three enter new
processes. The three quick returns are FastChat → Home, Files → Home and
Home → Accelerometer (frames 15, 23 and 25). Changing cards within Home
does not count. The probe timed each copy separately before submission.
Serial logging, guest scheduling and first touches influence these times.
A single run of each short script cannot establish smoothness or a tail
latency guarantee. For example, the slowest warm copy with delayed release
took 3.69 ms despite its 0.84 ms median.

**Why wait a second?** Immediate release recycled the memory but made the
three quick returns take about twice as long. With the delay, those calls
took 7.24, 7.10 and 8.60 ms. The short tour still populated all 3,604 pages.
At the idle check 904 remained. Only then did the test reopen Home (16.15 ms)
and the edited FastChat draft (15.69 ms), comparing all four additional
images to the expected pixels. The draft still showed “h”. Delaying the work
moves it to a return after a longer absence. One second is an experimental
choice. It allows one timed wait on the existing command pipe, then
indefinite sleep. Refocus cancels the discard.

## Direct drawing on the host

The [host comparison](https://github.com/fuego-ironworks/cheap-phone-os/blob/62b7a8cf8b477de71d8c90e7fdd619ba9d42d49d/instruments/accelerometer/parity.c)
replays 256 forced draws against the pinned upstream C renderer. The direct
case reproduces the old draw path using the same instrument source.
It does not time opening or handing off DRM. The shared source has 2,880
bytes per row and the alternating destinations have 2,964. Every pixel,
guard and padding word matched. The order rotates and validation is outside
the timers. Measurements use pre-touched ordinary RAM in the same job as
the five boots. Medians and 95th percentiles exclude the first two frames.

| Path | Draw and transfer median, µs | p95, µs | Transfer alone median, µs |
| --- | ---: | ---: | ---: |
| Earlier direct drawing | 129.34 | 156.98 | No transfer |
| Shared frame, full copy | 381.23 | 408.97 | 248.00 |
| Shared frame, bounded copy | 182.13 | 210.47 | 52.99 |

Even the shorter path costs more than drawing directly in this test.
The benefit of centralized ownership is avoiding display reacquisition
on each switch. These host times omit IPC and KMS. Do not compare their
absolute values with emulated ARM execution.

## Repeat on the integrated source

[Repeat job](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53212335019/job/164783877494) on [the integrated source](https://github.com/fuego-ironworks/cheap-phone-os/tree/a6261b24d2635151264f101fa5a66215d934016c/instruments/accelerometer)
used the same controls and sequence. Both sets of measurements are in
the TSV, keyed by job and probe. Timings vary between runners. The
copy totals and idle page counts agreed.

| Probe | Warm copy median, ms | Quick return median, ms | Slowest of six switches, ms | Shared pages at frame 25 | After idle |
| --- | ---: | ---: | ---: | ---: | ---: |
| full-keep | 2.96 | 8.46 | 30.07 | 3,604 | 3,604 |
| bands-drop | 0.82 | 15.82 | 32.20 | 904 | 904 |
| bands-keep | 0.87 | 8.52 | 25.72 | 3,604 | 3,604 |
| full-drop | 3.00 | 16.53 | 32.81 | 904 | 904 |
| bands-idle | 0.90 | 9.23 | 30.22 | 3,604 | 904 |

In a separate series of 12 fresh launches per program on that runner,
the median from swipe recognition to the first Home acknowledgement was
25.28 ms from Accelerometer, 24.64 ms from FastChat and 24.83 ms from
Files. This measures a first launch. The quick-return column measures reuse.
An [earlier run](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53211111720/job/164779940255)
had first Home waits of 242.87 ms and 129.91 ms among otherwise successful
boots. A passing pixel comparison alone cannot establish a latency bound.

One [intermediate attempt](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53212054921/job/164782966673)
passed the 54 ordinary and matched boots but failed the full-copy control.
After seven poses the owner filled the background without copying pixels
and the instrument reported expiry at guest time 3.825 s. A fresh reading
recovered at 3.840 s. This produced 26 commits. The trace could not identify
the cause of the delay. Exclude that boot from the equal-work comparison
and keep the expiry guard. Checking only the eventual screenshot would
have missed the intermediate blank. The [same revision on rerun](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53212054921/job/164783622370)
completed all five probes with the original checks.

The pre-Linux replay exposed a separate error while combining changes.
It has two direct surfaces. Reusing the title after one successful pose
made the second image differ from the reference. The shared drawing code
now recognizes previously painted surfaces by address and requires a
visible reading. The direct backend also supplies its own blank fill.
[Six display states](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53212054938/job/164782966630)
matched on the host and virtual ARM board. This fixture runs with a
synthetic clock and supplies no boot timing.

## When a second copy remains

The [separate before-to-after Linux handoff](https://github.com/fuego-ironworks/cheap-phone-os/tree/ad6032a8414489f40acaba7a290c58eaa8b44e22/kernel/experiments/handoff)
uses a fixed RAM framebuffer. Its memory map and copies differ from the
virtio-gpu results above. Before Linux, the wrapper copies a finished image
from one of two direct buffers to the fixed scanout. The early buffers are
disposable at Linux entry. Do not charge them for the lifetime of Linux.

Under Linux, the [simplefb adapter](https://github.com/fuego-ironworks/cheap-phone-os/blob/ad6032a8414489f40acaba7a290c58eaa8b44e22/kernel/experiments/handoff/screen_fb.c)
requires a 2,880-byte pitch, maps 3,686,400 bytes of scanout outside allocatable
Linux RAM and reserves a 3,686,400-byte staging array inside it. The renderer
file is additional. PID 1 copies into staging, checks freshness and then
copies the entire staged image into the active scanout. A full submission
therefore copies **7,372,800 payload bytes**. A qualifying warm pose would
still copy **4,671,360**. These are code-path calculations. The handoff test
does not time sustained motion. Removing staging would expose late or
rejected frames to an active scanout. Even a valid update can tear.

## What to keep and what to measure next

Keep two scanout buffers and private renderer mappings. A single scanout
could expose an unfinished frame. A single writable scratch file mapped
into all children would let a late writer corrupt the foreground before
the generation check. A safe lease would need to revoke access or wait
for the old writer, including a stalled writer. Drawing into a private
file and releasing its backing only from its writer avoids that dependency.
The programs are trusted peers.

A packed three-band source would occupy 984,960 bytes before metadata, but
would still need a way to initialize the title and recover both scanouts.
RGB565 would halve payload at the cost of losing color precision and
requiring format support or conversion. Neither alternative was implemented.
A smaller next experiment is to measure FastChat typing separately and
track keyboard and text damage for **each** destination. Full redraws on
focus remain the safe starting point.

The [A1 hardware record](../miro-profiles/a1-pixel-hardware.tsv) establishes
touch coordinates. Its retail panel dimensions are unconfirmed. The
[backup A1 memory sample](../miro-profiles/miro-a1.md) describes another
measurement context. No A1 pitch, KMS allocation, sustained bandwidth,
switch latency, panel light time or power-on improvement follows from this
run. The virtual image requires a 720 × 1280 display and is not flashable.

Once a board can safely drive its actual panel, record both returned
pitches and sizes, per-file resident pages and the actual changed-frame
rate. Alternate retention policies on the same device. Include immediate
returns and returns after long pauses, cold and warm KMS slots, typing,
file navigation, tilt, sensor expiry and recovery. Record page faults,
copy and ioctl intervals, missed deadlines, lost input and the first
correct visible response using synchronized video. Compare distributions
and the worst pauses before choosing a phone timeout.

## Reproduction and limits of the comparison

Use the [virtual boot workflow](https://github.com/fuego-ironworks/cheap-phone-os/blob/8d07f58111bb71d4d678983b74655220801e7da9/.github/workflows/accelerometer.yml)
with its pinned renderer and Linux sources. The `host` target in
`instruments/accelerometer/Makefile` emits the three draw paths and two
copy timers. The `all` target also produces the static ARM programs and
ramdisk. With the workflow's kernel, invoke `boot_test.py` as in the virtual
boot step. The five named logs in the [run artifact](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53211596106/artifacts/18428809696)
come after the 18 ordinary and 36 matched boots. The test machine is a
Cortex-A15 model with 256 MiB, virtio-gpu, a tablet and a read-only ext2
fixture. The ramdisk in the first measurement was 52,309 bytes with SHA-256
`193fd2f5a787ce689f899a6b2030613a709d08cd24e2c0cd9b98acae6bc91321`.

The [repeat artifact](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53212335019/artifacts/18430049620)
contains a 52,349-byte ramdisk with SHA-256
`547c79ed2bba8ba806cd993fef8593b10d2cf7a3164b208f54faff2c13a4b3bb`.

The [instrumented original](https://github.com/fuego-ironworks/cheap-phone-os/actions/runs/53210221072/job/164777115167)
independently recorded the same pitch, 92,160,000 copied bytes and 3,604
pages at the last commit. The later full-copy control uses the new
shared-file layout and renderer, so it isolates copy policy. The original
layout put the readiness word first, sharing a page with pixels.

In the TSV each block follows serial commit order. Times are guest boot-clock
nanoseconds. Renderer numbers 0–3 are Accelerometer, Files, FastChat and
Home. A dash means the field does not apply. The idle column records only
the sample after the common or extended sequence. Check the first 25 rows
of each probe for the common totals. Frames 26–29 are extra and add
14,745,600 bytes to the delayed probe. Names and event types follow the
verified image sequence. No timing comes from the physical phone.

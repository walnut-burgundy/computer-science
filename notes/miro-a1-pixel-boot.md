# Booting the MIRO A1 and the original Google Pixel

Should a slow accelerometer delay the first letter typed into FastChat?
On the same A1, that sensor is indispensable if the first program is a
spirit level. **Which work belongs on the critical path depends on the
first action the user wants to take.**

## What Google moved on the Pixel

In its [Android 8.0 study](https://source.android.com/docs/core/perf/boot-times), Google
reported about 1.2 GB of reads during Pixel startup. It recommended
deferring unnecessary reads and measured how much time it saved by running
independent tasks together.

In the [Pixel XL startup file](https://android.googlesource.com/device/google/marlin/+/d18cc74bb05581d9eef0323017f102622d7a3a46/init.common.rc),
`init` requests the compositor, boot animation and graphics services before
mounting partitions that may need a filesystem check. The animation can run
while the check proceeds.

| Change in Google's study | Reported effect |
| --- | --- |
| Start the animation before late mounts | 2 s earlier when no filesystem check ran |
| Stop the animation immediately on the exit signal | 5 s saved on Pixel XL |
| Tune storage I/O | 2 s saved on normal boot, 25 s on first boot |
| Run independent initialization commands in parallel | 1.5 s saved |
| Trim kernel configuration and drivers | 0.3 s saved |

Starting the animation sooner changes when the user sees progress. Ending
it promptly can reveal the next screen sooner. Neither result times a
successful tap. The entries cover different boot conditions and cannot be
added together.

## What the first program on the A1 can do while the rest starts

The A1 experiment asks whether the person could be typing during the
interval Android would normally spend showing an animation.
For each candidate, work backwards from one action to the hardware and
services it requires. Start the clock at the power button with the phone
fully off. Google's
[rearview camera design](https://source.android.com/docs/automotive/camera/evs/camera-hal)
uses the same reasoning when the ordinary Android camera and display
services would arrive too late.

| Selectable first program | Count success when… | What can wait |
| --- | --- | --- |
| FastChat | A typed character appears in an editable local draft and survives the switch to the regular UI. | Connecting, sending, loading old conversations |
| Material Files | A tap opens a known, permitted file and the correct contents appear. | Thumbnails, recursive indexing, unrelated volumes |
| Accelerometer | A fresh, correctly scaled reading appears and follows a tilt. | Directory reads, keyboard, network |

These are alternative benchmarks. The design lets us choose which one
starts first. The one-second target for a fresh reading belongs to the
instrument trial. Keep private data locked until authorization and time
the wait for unlock separately.

The [Cheap Phone OS prototype](https://github.com/fuego-ironworks/cheap-phone-os/blob/e30650299a01bc1fe0c79e311e83fb9538c1c64d/instruments/accelerometer/README.md)
takes Android startup off the path to first use. A small Linux init starts
the instrument and a sample file browser independently. They use Linux input
events and display buffers directly, so neither waits for Zygote,
`system_server`, package discovery or Home. This separate Linux boot
experiment has yet to demonstrate a handoff to Android.

In virtual ARM tests, Files still worked without the sensor. Without the
display, the instrument received a sample but could show nothing. The test
browser reads a directory in memory. It cannot establish that Material
Files can open a real document.

A general framework saves programmers the effort of coordinating many
applications. The phone can end up paying part of that cost at every boot.
For example, the prototype prepares a fixed program list and icons at build
time. Changing that list costs a rebuild. We also take on responsibility
for display ownership and input. Test one display owner across switches,
discover the touchscreen by its capabilities and check for a second panel
reset, a blank interval or a lost keystroke.

The [follow-up display experiment](miro-a1-display-costs.md) compares that
direct renderer with a single display owner. It measures how many pixel
pages remain after switching and how much work returns when those pages
are released.

## Hardware that changes the decision

[Hardware specifications and sources by field (TSV)](../miro-profiles/a1-pixel-hardware.tsv)

| Component | MIRO A1 | Pixel (2016) | Pixel XL (2016) |
| --- | --- | --- | --- |
| CPU | [SC9863A reference](https://www.unisoc.com/en/product/SmartPhoneUS/9863A), eight Cortex-A55 cores up to 1.6 GHz | Snapdragon 821, four cores, 2.15 / 1.6 GHz | Snapdragon 821, four cores, 2.15 / 1.6 GHz |
| Graphics | PowerVR Rogue GE8322 | Adreno 530 | Adreno 530 |
| RAM, advertised | 2 GB | 4 GB LPDDR4 | 4 GB LPDDR4 |
| Storage, advertised | 32 GB | 32 or 128 GB | 32 or 128 GB |
| Screen | 576 × 1152 per retail listing, physical mode unconfirmed | 5″ FHD AMOLED | 5.5″ QHD AMOLED |
| Software compared | Stock Android 14, ARM32 apps, Linux 5.15.149 | Android 8.0 study | Android 8.0 study |

[Google's specifications](https://support.google.com/pixelphone/answer/16043605?hl=en) list Android
7.1 at launch. The study leaves the tested storage capacities unspecified.
The A1 core count and clocks come from the chip family's specification.
The handset's frequency limits remain unmeasured. Its [board record](https://github.com/fuego-ironworks/cheap-phone-os/blob/e30650299a01bc1fe0c79e311e83fb9538c1c64d/hardware/miro-a1/STATUS.md)
identifies eMMC and a 720 × 1280 **touch** surface. The virtual display uses
those dimensions too. Neither identifies the [actual panel](https://github.com/fuego-ironworks/cheap-phone-os/blob/e30650299a01bc1fe0c79e311e83fb9538c1c64d/hardware/miro-a1/display-startup.md).

Two consequences follow for [architecture selection](architectural-compilation.md).

- **Storage.** The Pixel XL configuration sets read-ahead to 2,048 KiB on
  its UFS path. On the A1, first measure which reads the selected action
  needs. Prefetching unrelated data on eMMC could make that action wait longer.
- **Memory.** The [backup A1](../miro-profiles/miro-a1.md) reported 1,892 MiB
  of kernel-visible memory and 1,419 MiB of swap. These are capacities from
  one handset. [Other A1 sessions](../miro-profiles/README.md) establish
  runtime and graphics facts separately. Google suggests delaying zRAM
  setup until boot completes. Test that choice here by checking memory
  stalls and lost input while the keyboard and first program are both live.

## How to tell whether the change helped

A separate C67 reboot on 1 January 2027 illustrates the distinction.
The log puts **22.975 s** between `system_server` start (17.796 s on the
boot clock) and the lock-screen status-bar event (about 40.771 s).
It leaves both the CPU time spent in `system_server` and the time of
the first successful Home swipe unresolved. Physical A1 cold-start time
remains unmeasured.

[Repeat cold starts](https://github.com/fuego-ironworks/cheap-phone-os/issues/30) on one A1 with
each program selected. Record first light, first useful response, unlock,
phone service and completion of deferred work. Delay the sensor and repeat.
If typing also starts later, look for a shared wait. If the first letter
appears promptly but typing freezes when indexing begins, the user still
pays for the work. Record the worst later pause as well. Preserve charging,
thermal protection, storage integrity and recovery throughout.

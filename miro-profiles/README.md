# MIRO Android 14 measurements

The C67 reported **1,883 MiB more kernel-visible memory** than the backup A1, rounded to the nearest MiB. Its swap capacity was larger in absolute terms and smaller relative to memory. Neither counter records memory pressure at startup.

| Historical observation | MIRO A1 | MIRO C67 |
| --- | --- | --- |
| Android build family | Android 14 / API 34 | Android 14 / API 34 |
| Application ABI list | armeabi-v7a, armeabi | arm64-v8a, armeabi-v7a, armeabi |
| Kernel | armv7l 5.15.149 | aarch64 4.19.191 |
| Runtime page size | 4,096 bytes | 4,096 bytes |
| CPU | SC9863A family, Cortex-A55 by platform reference | MT6765, eight Cortex-A53 cores, part 0xd03 |
| CPU frequency policies | Unknown on this unit | Cores 0–3 at 900–2,200 MHz, 4–7 at 400–1,600 MHz |
| Graphics | PowerVR Rogue GE8322 | PowerVR Rogue GE8320 |
| MemTotal | 1,892.26 MiB | 3,774.87 MiB |
| SwapTotal | 1,419.19 MiB | 2,076.17 MiB |
| SwapTotal ÷ MemTotal | 75.0% | 55.0% |
| Formatted /data | About 25 GB | 47G, ext4 with inlinecrypt |
| Timed power-on to responsive Home | Unmeasured | Unmeasured |
| Confirmed launcher ANR events during boot | Unknown | Unknown |

The [September 26 A1 memory record](miro-a1.md) concerns a backup handset. A second A1 was its measurement host. The [runtime facts](miro-a1-facts.tsv), [CPU notes](miro-a1-armv7-abi.md) and [graphics results](miro-a1-powervr-ge8322.md) describe separate sessions with no verified unit match. The A1's historical draw timings cover small shader tests. They do not measure Home rendering.

The [October 5 C67 record and October 6 follow-up](miro-c67-hardware-2026-10-05.tsv) include two live zygotes and a measured 4,096-byte runtime page. Frequency ranges describe policy limits. The [memory notes](miro-c67.md) distinguish the observed block path from the inferred storage type. Storage latency, current free space and swap backing remain unknown.

[Booting the MIRO A1 and the original Google Pixel](../notes/miro-a1-pixel-boot.md) uses these measurements to decide which startup work each first program needs. The [A1, Pixel and Pixel XL specifications](a1-pixel-hardware.tsv) give the source and evidence for each hardware field.

## Reproduce the comparison

The [manifest](sources.tsv) gives the Git blob ID and immutable source link for each of six unmodified files. In this directory, `node compare.mjs` checks the copies against the manifest, parses the historical records and prints [comparison.tsv](comparison.tsv). The program reads no phone state. It converts Linux memory counters from kB to MiB by dividing by 1,024. It keeps the two page observations independent and does not add swap to RAM.

These September and October snapshots predate the January C67 reboot. That reboot still leaves the interval from cold power-on to the first successful Home gesture unknown. The [startup study](https://github.com/isomorphisms/just-start-already/issues/1) needs the following measurements on each handset.

- Time the lock screen, unlock, Home draw and first successful Home gesture from one power-button press. Record the interval spent unlocking separately and keep failed attempts.
- Use boot events to measure package scanning. Record the Home process and matching ANR reasons on the same boot. A later memory snapshot cannot reconstruct startup pressure.
- Compare repeated starts within each handset and build before comparing phones. A different launcher, application set or update state changes the workload.

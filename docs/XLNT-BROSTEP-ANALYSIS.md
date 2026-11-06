# XLNT-Brostep Vol. 1 — Full Pack Analysis

> Source: `C:\samples back up\XLNT-Brostep Vol. 1`
> Analyzed: 2026-11-05 · 770 real files / 751 MB on disk (54 `.DS_Store` junk + 4 promo TXTs excluded from stats)

## 1. Overview

Professional-grade brostep construction kit. The pack is split into four
audio categories (**Drums**, **FX**, **Loops**, **One Shots**) plus a
**Serum Presets** folder that ships **150 Xfer Serum patches** and
**20 custom wavetables** — the patches and wavetables are designed to be
used together.

Layout:

```
XLNT-Brostep Vol. 1/
├── Drums/
│   ├── Drum Loops/        → 9 subfamilies × 10 = 90 loops
│   └── Drum One Shots/    → 7 subfamilies = 154 one shots
├── FX/                    → 9 subfamilies = 85 files
├── Loops/                 → 5 subfamilies = 81 files
├── One Shots/             → bass/synth shot families = 170 files
└── Serum Presets/
    ├── XLNT-Brostep Serum Presets/   → 150 .fxp
    └── XLNT-Brostep Wavetables/      → 20 .wav
```

## 2. Inventory

| Class | Files |
|---|---|
| WAV audio (incl. wavetables) | 600 |
| Serum .fxp presets | 150 |
| TXT promo/readme | 4 |
| `.DS_Store` (macOS junk) | 54 |
| **Total** | **808** |

Audio header scan: **0 unreadable WAVs** (wave module parsed all 600).

## 3. Audio metadata profile

| Property | Distribution |
|---|---|
| Sample rate | 48 kHz × 475 (79%), 44.1 kHz × 125 (21%) |
| Channels | stereo × 580, mono × 20 |
| Bit depth | 32-bit × 347, 24-bit × 105, 16-bit × 148 |
| Total audio | ≈ 37.4 minutes |
| Duration | max 25.6 s (ambience loop), min 0.107 s, **median 2.4 s** |

Typical one shot: 1–3 s, 48 kHz stereo, 24/32-bit. Loops run 4–8 bars
(BPM-tagged in filename).

## 4. Taxonomy with counts

### Drums (244)
- **Drum Loops** (90): Build, Crowd, Cymbal, Full, Hihat, Perc, Shaker, Top (10 each)
- **Drum One Shots** (154): Snares × 40, Kicks × 40, Percs × 22, Claps × 12,
  Toms × 10, Fills × 10, Cymbals (Crashes × 10, Closed Hihats × 10,
  Open Hihats × 10, Rides × 10)

### FX (85)
Ambience, Downlifters, Impacts, Noise Loop, Reverb Swell, Risers, Sweeps
(10 each) · Sub Drops (5)

### Loops (81)
Bass loops × 30 · Melody Loops × 20 · Vocal Chop × 11 · Electro × 10 · Arp × 10

### One Shots (170)
- **Bass Shots** (149): Growls × 26 · Gun Shot Basses × 25 · ZomBasses × 17 ·
  Reese × 16 · Sustains × 13 · Skrill Basses × 11 · Yois × 10 ·
  Glitch Growls × 10 · Elephants × 10 · Riddim Basses × 7 · Yoinks × 5
- **Synth Shots** (30): Try It Lasers × 10 · Stabs × 10 · Chord Hits × 10

### Serum content (170)
- **150 .fxp presets** + **20 wavetables** — see sections 6–7.

## 5. Naming conventions

- **BPM tokens** appear inside filenames (dominant: `150` × 70, `140` × 43,
  plus `03`–`06`-style index numbering inside families).
- **Key/note letters** `A–G` (+ flat/sharp) appear across loop names —
  loops are key-tagged, one shots are not.
- **Serum presets follow strict family prefixes**:

| Prefix | Family | Count |
|---|---|---|
| `XLNT-BS` | Bass / drop patches (Reese, Riddim, Yoi, Yoink, Zombro, FM…) | ~95 |
| `XLNT-GROWL` | Growl / tearout patches | 24 |
| `XLNT-LD` | Leads (Elephant, Lazer, Scream…), mostly bass-adjacent screams | ~20 |
| `XLNT-PL` | Plucks | 6 |
| `XLNT-KEY` | Keys / melodic hits | 5 |
| `XLNT-SYNTH` | Synth (supersaw, stab saws) | 4 |

- **Wavetables** use `XLNT WT - <name>.wav` (one `XLTN WT` typo variant).

## 6. Serum preset catalog (150)

File-size range 3.3 kB (minimal) – 3.7 MB (embedded wavetables). Complete
name list, grouped:

- **BS (Bass/drop):** Abusing Sine, Band Together, Boy Zombie 01–04, Break My
  Back 01–02, Brojob, Bromosexual, Cake Farts, Call Me Papa, Church Of Skrill,
  Clean Up Crew, Dat Detune Trick, Diamond Cutter, Dragon Ballz Fruit 01–05,
  Dubstep All The Way, Easy Drop 01–02, Edging Filler, Fapper Jax,
  Faster Fapper, FM Clam Jumper, FM From Eggs, FM Good Old Days,
  FM Red Cheeks Clapper, FM Redux Chomp, FM Riot, For Tanner Not Terror,
  Garage Karate, Goon Squad, In All Seriousness, Lemon Stealing, Meat Spin,
  Mudboy 01–02, Not So Fair, Ooo Waw, Piper Nooo, Quick Shot,
  Reese 2 Sines 1 Filter, Reese Grinder App, Reese Noisyuh, Reese Phatty,
  Riddim But Trench, Riddim Cumquat, Riddim My Trench, Riddim Neck Check,
  Riddim Not Trench, Riddim Step, Scream All Over Me, Scream Apologist,
  Scream Crazy Crow, Scream Daddy 01–03 + Chill, Scream Let Go Bro,
  Scream Mcgee, Scream Try It, Slappin Aliens With It, Sorry 4 The Names,
  Stepdad Step 01–03, Stepdads Drillbit 01–03, Sushi, Troup Finder,
  What U Doing Step Wub, Wop Ooo Ooo Op, Wow Em Wah Wow Wah,
  Yoi Boi Toi 01–04, Yoi Open Wide, Yoink Addict 01–02, Yoink It Erryday 01–02,
  You Barking, Zombro 01–03, ZomTheythem 01–04
- **GROWL:** Bro Chill 01–02, Broasuarus, Bump N Grind, Chompin On 2012,
  Cult Of Sonny, Dads New Boyfriend, Dupe Check, Fcucking Yumsome,
  Fully Bricked 01–02, Gutteral Punk, Its Done, New Day Wow, No FM8 Needed,
  Nut Dropper, Omni Boss, Ramen Boy, Sgnarly, Sold Yet_, Stepbros Stepdad,
  Sunny Skin Routine
- **LD:** Best Bro Award, DM Skrill Slide, Elephant Ears, Elephant Slide,
  Elephant Tits, Elephant Titus Sack, Elephant Watch 01–02, Lazer Buttcheeks,
  Lazer Erect 01–02, Lazer Pointer Sex, Lazer Skill Scream 01–02, Nosey
  Sister, Revival, Spacefacer, Spooky Uncle
- **PL:** Broseph, Classic Step Bro, Dad Came Back, Dads Drunk Again,
  Peneltrate, Ur Good Bro
- **KEY:** Banger Upbeat, Bump, DMTizzle, Mau5organ, Up And Up
- **SYNTH:** Lana Rhodes Keyboard, Lawyer Up, Stab Saws, The Supersaw

## 7. Wavetable library (20)

Brute, Dirt Monster, Filter FM 2, Growly Crunch, Invaders / Invaders 03 /
Invaders 3, Lazor Punch, Phat Saw, Riddim 14/16/18/21/22/23/25, Skilly,
Square Growl, Tearout 14 (+ `XLTN WT - Dirt Monster` typo twin).

## 8. Integration with serum-head generator

The 150-patch library maps cleanly onto the generator's eight types:

| Generator type | XLNT families | Best template candidates |
|---|---|---|
| **Bass** | BS, GROWL, bass shots | Reese Phatty, Reese 2 Sines 1 Filter, Riddim Step, FM Riot, Sgnarly |
| **Lead** | LD | Elephant Watch 01, Spacefacer, Revival |
| **Pluck** | PL | Classic Step Bro, Peneltrate |
| **Keys** | KEY | Mau5organ, Up And Up |
| **Synth** | SYNTH | The Supersaw, Stab Saws, Lawyer Up |
| **Choir / Guitar / Pad** | — | (not present in pack — keep stock templates) |

Caveats for templating:

- Presets referencing `XLNT WT - *` wavetables only render fully when the
  wavetable files are installed in Serum's wavetable folder (default:
  `Documents/Xfer Records/Serum Presets/Wavetables`). 3.7 MB patches embed
  their tables; small ones may not.
- Family prefixes give the generator a ready-made naming taxonomy:
  `XLNT-BS <name>` / `XLNT-GROWL <name>` …
- BPM-tagged loops (`150`, `140`) pair with the doc
  `docs/VIBE_WORKFLOW.md` tempo guidance (140–150 BPM is the pack's house
  tempo).
- Wavetables `Riddim NN` + `Phat Saw` are drop-in OSC-A/B sources for the
  `Synth`/`Bass` profiles' wavetable slots.

## 9. Provenance & QC notes

- The four TXT files are Telegram/warez-promo ASCII art (BEATTALK,
  GET IT, MUZKURS, SHITNABEAT). The pack clearly circulates as a free
  promo; license status unknown — treat as personal-use.
- 54 `.DS_Store` files are macOS artifacts; safe to delete/ignore.
- One intentional typo pair exists (`XLNT WT` vs `XLTN WT - Dirt Monster`) —
  keep both names if Serum references either.
- All 600 WAVs parse cleanly; no zero-length or corrupt headers found.
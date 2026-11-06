# Speculative Notes

Observations and open questions from the Neon Wave analysis. Written for future readers, not as settled fact.

## On “same sound, different patch”

Two `.SerumPreset` files can be byte-different and still render identically because:

- The importer (`SerumImporter.cpp`) only maps a subset of `plainParams`. Unmapped keys are retained in provenance and do not affect the typed `Patch`.
- Absent keys fall back to defaults (`num("kParamOctave", 0.0)`, `baseNote` defaults to 60). A sparse file and a dense file can collapse to the same mapped state.
- Metadata JSON, zstd framing, and unused modules (empty ArpClips, unused ModSlots) change the file without changing the audible result.

Speculation: a “pack” may contain more internal redundancy than its file count suggests. Measuring unique mapped-parameter tuples (not unique files) would give a tighter count of distinct sounds.

## On the keyboard / octave offset

The generator’s early sparse output wrote a random `kParamOctave`. Real presets that sound correct at the host’s default octave either omit the key or set it to 0. The host computer-keyboard “z” (octave down) was compensating for that offset, not revealing a hidden MIDI mapping inside the plugin. The plugin’s own keyboard dock labels MIDI 60 as C3 (`n/12 - 2`), which is Serum’s naming, not a second pitch system.

## On what a “vibe” actually is

The strongest signal in the pack is naming, not parameter extremes. The ranges are tight (detune mean 0.056, unison mostly 2 or 4). A different vibe is more likely to be expressed by a new lexicon and modest range shifts than by radically different numbers. A prompt chain that only rewrites names and keeps the same profiles will still feel like the same pack. A chain that also shifts the profiles (more drive, less unison, slower attacks) is what produces a new pack.

## On template size

Keys and Guitar templates are large because they embed wavetable or sample data. Using the smallest file per type avoids shipping copyrighted factory tables in generated presets. A future version could optionally embed a user-supplied wavetable path reference instead of cloning the embedded payload.

## On the shared skeleton

Every file carries 64 ModSlots, 3 FXRacks, and full Arp/Clip arrays even when most are empty. This is not waste; it is the compatibility surface. A generator that omits them produces a file Serum will load but that will not round-trip cleanly through the ZYG importer or through a later “re-export” pass. Keeping the skeleton is the correct default.

## Open questions

- How many of the 50 files are unique after mapping? A hash of the mapped plainParams per type would answer this.
- Does the pack’s “analog drift” come more from detune or from the LFO/mod routes that were not summarized here?
- Would a second real pack (e.g. a modern bass pack) show range shifts large enough to be detectable, or only naming differences?

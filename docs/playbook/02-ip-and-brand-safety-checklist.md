# 02 — IP, Trademark & Originality Checklist

> *Practical product guidance before commercializing a project inspired by a social media UI mockup.*

---

## 1. Current Audit Status

### Already Safe
- [x] **Zero Copied Image Assets**: The uploaded reference image is **not** embedded or served anywhere in `/home/user/kissa-lab`. All hardware icons, dot-matrix digits, curves, and animations are original code.
- [x] **Broad Aesthetic Elements**: Celadon/sage + alabaster palette, frosted glassmorphism, dot-matrix typography, and circular dials are non-exclusive design trends.

### Completed & Remaining Items
- [x] **Mockup Hardware & Profile Names (`src/data/kissaData.ts`)**:
  - `ARES-90 JP` → `KISSA-90 LEVER`
  - `SIGMA LITA-BR` → `KYOTO-PID S1`
  - `ARES-64 BURR` → `SHINANO-64 BURR`
  - `SIGMA MONO-JP` → `KOMOREBI-MONO`
  - `OPL Var.PR.` → `Kyoto Var. 9-Bar`
- [x] **Real Japanese Roaster / Tea House Names (`src/data/kissaData.ts`)**:
  - Replaced with original lots: *Arashiyama Mist Lot #04*, *Kamogawa Light Lot #08*, *Gion Velvet Kissaten*, and *Uji First-Flush Tencha*.
- [x] **Signature Layout Differentiation**:
  - Added vermilion *Hanko* status dot on the sun emblem, live Dot-Matrix Kyoto Clock, clickable **Active Bean & Ratio** ribbon above the dial, compact Komorebi icon toggle, and live extraction yield streaming.
- [x] **BLE Scale Messaging**:
  - Labeled simulated scale fallback clearly as `試用秤 · Demo Telemetry Scale Active` when no physical BLE GATT scale is paired.

### Logo Lineage (original, never traced)
- [x] **Sun-ray emblem retired** — it was too close to a third-party mark. Replaced first by an *Ensō*, then by the grounded *chawan* Kamon.
- [x] **Current mark: 鳥居 · Gate in the Cup — From Above** (`src/components/KissaToriiLogo.tsx`)
  - The point of view is taken from a reference photograph of a vermilion torii standing in a cup of black coffee: you look **down into** the cup, the top of the beam is foreshortened so you can see its top surface, and the gate's reflection trembles in the coffee below.
  - Built in five layers — alabaster cup → crema ring → espresso → mirrored reflection (clipped to the coffee) → the gate itself.
  - The reflection is a real mirror: `translate(0, y0·(1+k)) scale(1, −k)` about the coffee line, at 17% opacity. Do not "fix" the transform by adding a second translate — that pushes the reflection out of the clip and it disappears.
  - Palette: soft vermilion `#C2503C`, shadowed beam top `#9C3A2B`, espresso `#33210F`, crema `#A9773F`, cup `#F7F6F1`.
  - **Nothing borrowed.** The torii and the cup are drawn from scratch; the photograph supplied only the camera angle, never geometry.
  - **Decision trail:** sun-ray → *ensō* → chawan *kamon* → bean-in-orbit → pure torii → torii in a mug (side on) → **torii in a cup, seen from above**. The bean was rejected as clutter; the side-on mug was rejected as flat compared with the reference.
- [x] **One-red rule**: the emblem, the Tasting Card *hanko* seal, and the low-water warning all use the single vermilion `#C2503C`. No second red anywhere in the app. The espresso and crema browns belong to the cup only.
- [x] **Originality guardrails for the mark**
  - Do not copy any existing shrine, cafe, or roastery logo — the gate is drawn from scratch, so no single source exists.
  - Keep the reflection subtle. At full opacity the coffee turns into a solid second gate and the mark doubles up.
  - The cup is the only place brown is allowed. Nothing else in the app may use espresso or crema tones.
- [x] **Alternate marks kept on file**: `brand-explorations/logo-options.html` holds the cup family — From Above (live), From Above without the reflection, From Above with black coffee (no crema ring), and the previous side-on Gate in the Mug — each one build pass away.

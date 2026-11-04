# DESIGN.md — PRANALA-TANI Dark Cyber-Bento System

> **Universal UI/UX Master Specification for PRANALA-TANI**  
> Aesthetic: **Dark Cyber-Minimalism** (Linear/Vercel/Raycast Bento Style) + **Agroklimat Telemetry Cockpit**  
> Status: Canonical Visual Spec for Rio Alfian's DEC 2026 Showcase

---

## 1. Visual Identity & Design Pillars

1. **OLED Pitch Black Dominance**: Background kanvas utama `#000000` pekat memberikan kontras optimal untuk grafik telemetri agroklimat dan efisiensi daya.
2. **Modular Bento Grid (12-Column)**: Komponen telemetri, matriks fusi cuaca, pengurai faktor XAI, dan log verifikasi Telegram dikelompokkan ke dalam modul kartu asimetris yang bernapas.
3. **Subtle Hairline Glassmorphism**: Permukaan kartu `#0A0A0A` dengan border halus `1px solid rgba(255, 255, 255, 0.05)`, specular glow radial pada hover, dan `backdrop-blur-xl`.
4. **Agroclimate Telemetry Typography**: Metadata, parameter sensor, dan status alert menggunakan font Monospace dengan tracking lebar (`tracking-[0.25em]`), dipadukan dengan display sans uppercase tegas untuk headline status.
5. **Kinetic Micro-Interactions**: Transisi fisika pegas (*spring stiffness 120, damping 25*), indikator detak (*pulsing dot*), dan live update WebSocket tanpa kedip.

---

## 2. CSS Design Tokens

```css
:root {
  /* Canvas & Surfaces */
  --bg-canvas: #000000;
  --bg-surface-1: #0A0A0A;
  --bg-surface-2: #111111;
  --bg-surface-3: #161B22;
  --bg-surface-glass: rgba(255, 255, 255, 0.05);

  /* Hairline Borders */
  --border-subtle: rgba(255, 255, 255, 0.06);
  --border-medium: rgba(255, 255, 255, 0.12);
  --border-active: rgba(255, 255, 255, 0.25);

  /* Text & Foreground */
  --text-primary: #FFFFFF;
  --text-secondary: #A1A1AA;  /* Zinc-400 */
  --text-muted: #71717A;      /* Zinc-500 */
  --text-disabled: #3F3F46;   /* Zinc-700 */

  /* Functional Telemetry Accents */
  --accent-normal: #39D353;   /* Terminal Green: Status Aman / Node Normal */
  --accent-telemetry: #00F5FF;/* Cyber Cyan: Sensor Stream / Data Fusion */
  --accent-xai: #A855F7;      /* Purple Glow: XAI & Cognitive Trees */
  --accent-waspada: #F59E0B;  /* Amber: Waspada / Pending Verification */
  --accent-kritis: #EF4444;   /* Danger Red: Siaga / Hujan Ekstrem / Sensor Fault */
}
```

---

## 3. Komponen Bento Spesifik PRANALA-TANI

| Modul Bento | Span Grid | Konten Utama | Aksen Visual |
| :--- | :--- | :--- | :--- |
| **00: Telemetry Header** | Full Width | Running indicator, switcher skenario simulasi, watermark "DATA SIMULASI" | Monospace Cyan & Pulsing Green Dot |
| **01: Hero Risk Level** | 8 Kolom (Desktop) | Status Level (SIAGA/WASPADA/AMAN), gauge skor risiko 0–100, rekomendasi aksi lapangan | Danger Red / Amber / Green |
| **02: HITL Telegram Feed** | 4 Kolom (Desktop) | Status verifikasi manusia (PENDING/VALIDATED), nama PPL, tombol aksi cepat | Amber $\rightarrow$ Emerald |
| **03: XAI Factor Breakdown** | 6 Kolom (Desktop) | Uraian kontribusi faktor (Curah hujan 3 jam, kenaikan air, saturasi tanah) dengan progress bar proporsional | Purple AI Glow & Monospace labels |
| **04: Weather Data Fusion** | 6 Kolom (Desktop) | Matriks perbandingan 3 API (Open-Meteo vs BMKG vs Yr.no) + Nilai Konsensus Trimmed Mean + Tag outlier | Cyan Telemetry & Outlier Badge |
| **05: Real-Time Waveform** | Full Width | Grafik interaktif time-series multi-parameter (Rainfall, Water Level, Soil Moisture) | Smooth Line Chart with subtle fill gradient |

---

## 4. Hallmark Floor Quality Rules
- Dilarang `transition: all`. Selalu spesifikasikan `transition-colors`, `transition-opacity`, atau `transform`.
- `overflow-x: clip` wajib terpasang pada `html`, `body`, dan root container.
- Semua elemen interaktif memiliki ring `:focus-visible` kontras tinggi.
- Animasi menghormati `@media (prefers-reduced-motion: reduce)`.
- Tidak ada gradien warna AI murahan (tanpa gradien ungu-ke-pink sembarangan).

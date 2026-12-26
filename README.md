# 🎄 Christmas Wonderland 3D · 冬日圣诞奇境

An interactive 3D storybook Christmas village built with **React 18 + TypeScript + Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`) + Vite**.

> **Privacy Note / 隐私说明**：本开源仓库中的 `public/user-photos/`（30 张相册图）与 `public/comic-cards/`（9 张漫画盲盒图）均已替换为程序化生成的圣诞演示占位明信片，不包含任何个人隐私照片或真实姓名。克隆后可按下方说明自由替换为自己的照片与祝福文案。

---

## ✨ Core Features / 核心亮点

- **🎨 Storybook Indigo-Violet × Tangerine-Gold Lighting**：Luminous deep indigo-violet night sky, soft cold shadows, overflowing warm tangerine-gold snow spills, dynamic mood-linked IBL `<Environment>`, `<SMAA />` post-process anti-aliasing, and zero-CDN offline-ready assets.
- **🏘️ Multi-Tier 3D European Christmas Town**：
  - 22m hero Christmas tree with 5 switchable themes, sculpted pedestal, animated circling 3D steam train & spiral light wave;
  - S-curve foreground promenade with festive pine arches, elevated Gothic stone church & swinging bronze bell (drops 140 snow particles + startled golden fireflies), lakeside arched stone footbridge, carved-ice Crystal Palace with walkable 360° ballroom, transparent sit-in Victorian Ferris wheel, Alpine cable car straight to the mountain castle, and walkable 360° Hogwarts-style Great Hall;
  - 4 transparent-glass 3D enterable shops (Blind Box & Gashapon Shop, Christmas Boutique, Bakery, Florist) with warm doorway snow-spill glow and animated window displays.
- **🧸 12 Switchable Characters & Living NPC Scripts**：
  - Third-person exploration (`WASD` / `Shift` / `E` / `[` `]`) with collision volumes, boot-print snow trails, brushable snowy shrubs, proximity-lit streetlamps, ground contact shadows, and NPC daily routines (chatting around the tree, rubbing hands by the sweet potato cart, pausing on the arched bridge to watch fireworks, and turning to wave when approached).
- **📖 Dual-Route Narrative Mini-Game & LocalStorage Save**：
  - **Route A (Cozy Healing)** & **Route B (Comedy Trio)** sharing 4 tactile mini-interactions (dig sweet potato, charcoal roast & flip, shake apple tree bell, hold-to-enchant peace apple), exclusive Heart / Rainbow-Chaos fireworks, Polaroid ending cards, persistent stamps, and cross-route cameo Easter egg;
  - Built-in `ErrorBoundary` + WebGL context-loss recovery + automatic `localStorage` persistence.

---

## 🚀 Quick Start / 本地运行

```bash
npm install
npm run dev
```

Build for production (static hosting / GitHub Pages / EdgeOne Pages):

```bash
npm run build
npm run preview
```

---

## 💌 Customize Your Own Gift / 自定义专属照片与祝福

1. **Replace the 30 Hanging Tree & Heart-Wall Photos**: Replace `public/user-photos/photo-01.webp` … `photo-30.webp` (and matching `-thumb.webp`) with your own images, and optionally edit titles in `src/scene/photoConfig.ts`.
2. **Replace the 9 Blind-Box Comic Cards**: Replace `public/comic-cards/card_01.webp` … `card_09.webp` and captions in `src/scene/interactionState.ts`.
3. **Customize the Wax-Sealed Opening Letter**: Edit `src/components/ChristmasLetterOverlay.tsx` and `index.html`.

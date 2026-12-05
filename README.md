# Teruyan Challenge — Smartwatch Edition (Amazfit GTS 4)

A Zepp OS mini app for the Amazfit GTS 4 smartwatch: an endless water-athletics runner featuring my original characters Teruyan, Ameyan, Hareyan, and Sumayan. Tap to double-jump, dodge obstacles, and chase a high score — on a 390×450 watch screen.

**Status:** v1.3.8 submitted to the Zepp app store (under review)

## About

- Same characters and game design as the [web edition](https://masaki2310.github.io/teruyan-challenge/) (password-protected, insiders only) and the Roblox edition (in development)
- Weather cycle (sun / rain / snow / thunder), character-specific hearts and scoring abilities, local best-score storage
- No network access, no data collection — the game runs entirely on the watch

## Implementation notes

- The entire game — loop, physics, rendering, UI — lives in a single page script (`page/gts/home/index.page.js`, ~34 KB), written for Zepp OS's constrained JavaScript runtime
- Rendering is optimized for a low-power watch CPU: draw calls are cached and only re-sent to the device UI layer when something actually changed
- Character art assets are **not** included in this repository (only code is published)

## Files

| File | Role |
| --- | --- |
| `app.json` | Zepp OS app manifest (app id, permissions, page routing) |
| `app.js` | App entry / lifecycle |
| `page/gts/home/index.page.js` | The whole game |
| `page/gts/home/index.page.json` | Page config |

## Related projects

- Web edition: [play](https://masaki2310.github.io/teruyan-challenge/) (password-protected, insiders only)
- Roblox edition: [teruyan-challenge-roblox](https://github.com/Masaki2310/teruyan-challenge-roblox)
- Updates on X: [@teruyan_otoku](https://x.com/teruyan_otoku)

## License / rights

© MASAKI. All rights reserved. Published for portfolio and review purposes only; no license is granted to reuse, redistribute, or create derivative works. Characters and artwork are the developer's original IP.

---

# てるやんチャレンジ 時計版（Amazfit GTS 4）

Amazfit GTS 4（Zepp OS）向けのミニアプリ版てるやんチャレンジ。タップでダブルジャンプしながら障害物をよけるエンドレスランで、天気サイクル・キャラごとの能力・ベストスコア保存つき。通信なし・個人情報の収集なし、時計の中だけで動きます。

- v1.3.8 をZeppアプリストアへ審査提出済み
- ゲーム全体が1つのページスクリプト（約34KB）に収まった構成で、時計の低電力CPU向けに「画面の変化があった時だけ描画を送る」最適化を実装
- このリポジトリに含むのはコードのみで、キャラクターの画像素材は含めていません

関連: [Web版](https://masaki2310.github.io/teruyan-challenge/)（合言葉制・身内限定） / [Roblox版](https://github.com/Masaki2310/teruyan-challenge-roblox) / X [@teruyan_otoku](https://x.com/teruyan_otoku)

© MASAKI. All rights reserved.（掲載コードはポートフォリオ目的のみ。再利用・再配布のライセンスは付与しません）

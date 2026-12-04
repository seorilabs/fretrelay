# FretRelay

짧은 멜로디를 듣고 기타 지판의 두 구역에서 같은 음을 찾아 연주하는 오프라인 연습 앱입니다. 36개 문제를 풀며 두 운지를 비교하고 놓친 문제를 복습할 수 있습니다.

## 개발

```bash
pnpm install --frozen-lockfile
pnpm run check
pnpm --filter @seorilabs/mobile start --web
pnpm run prepare:android
```

- `packages/product-core`는 프레이즈, 기타 지판과 연습 상태를 계산합니다.
- `apps/mobile`은 화면, 내장 음원, SQLite 진행 저장과 Google Mobile Ads 동의를 연결합니다. 웹의 개발 검수에서는 브라우저 저장소를 사용합니다.
- 음원은 자체 제작한 문제 은행을 바탕으로 생성합니다. `python3 scripts/prepare-practice-audio.py`로 다시 만들 수 있습니다.
- Google Play 배포 범위는 [출시 마켓](docs/01-planning/release-targets.md), 인수조건은 [v1 구현 설계](docs/design/2026-12-04-fretrelay-v1/design.md)에 있습니다.

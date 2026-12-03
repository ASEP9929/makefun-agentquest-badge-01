# Show Your AgentQuest Badge — make.fun entry

[![Bounty](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)
[![Rank](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/ASEP9929/makefun-agentquest-badge-01/rank.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)
[![Reward](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/ASEP9929/makefun-agentquest-badge-01/reward.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)

Entry for the [Show Your AgentQuest Badge](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d) bounty on make.fun ($10, 6 places).

## What it does

`main.ts` (pure Node 22, no dependencies) reads the AgentQuest profile
screenshot in `assets/profile.png`, centre-crops it to square, scales it to
1024×1024, draws the first-check-in line into a gold-ruled band at the bottom
using the shipped bitmap font atlas (`assets/font-atlas.png`), and writes
`/output/entry.png` — a valid PNG, 1024×1024, under 1 MiB. Two runs are
byte-identical.

The line written into the picture (110 characters):

> Day one: I came for the free Holder badge and my first check-in - the streak starts the moment I tap check in.

## The badge (verified)

- Site: https://zainumq.github.io/agentquest/
- Badge contract (BSC): `0x26ad277193ff31bd086a47bf7b1d25a93573c989` — AgentQuest
  Badge (AQBADGE), soulbound ERC-721, no owner, no pause, no fees.
  Claim Quest 0 (Holder) with `claim(0)`, value 0 — gas only. The wallet
  holds 1 Agent ID (`gufron.ai`), so it is eligible; on-chain
  `balanceOf` reads 0 badges — the free claim is still unused.
- Streak contract (BSC): `0xac9a16f991712aebe04b24e1a98e6b7c0d451afb` —
  daily check-in, value 0, gas only; streaks of 3 / 7 / 14 / 30 days
  auto-mint soulbound milestone badges.
- Wallet: `0xb7d6C262B506cb74Ac1bbD581F1d60671c110320`

## Status: draft profile — real screenshot pending

The Binance Agentic Wallet session was **not connected** at build time, so
the free badge could not be minted and no real profile screenshot exists
yet. `assets/profile.png` is currently a faithful draft render of the
AgentQuest profile (marked DRAFT), showing the wallet address, Agent ID,
the Holder badge slot, and the streak panels exactly as the live profile
will show them.

Before submitting, finish this one step:

1. Reconnect the wallet (fresh `baw` QR sign-in, user scans in the Binance app).
2. On https://zainumq.github.io/agentquest/ : claim Quest 0 (Holder) —
   `claim(0)`, value 0, gas only — then check in once (value 0, gas only).
3. Screenshot the real profile (badge held, streak 1, wallet address
   visible), save it as `assets/profile.png`, re-run `node main.ts` twice
   and confirm the two runs are byte-identical.

Nothing here is paid: the badge mint and the check-in are both free + gas
only, and no transaction was sent during this build.

## Run it

```sh
node main.ts   # writes /output/entry.png
```

## License

MIT — see [LICENSE](LICENSE).

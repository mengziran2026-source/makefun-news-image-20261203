# 3 December 2026 — the day's news on one page

[![make.fun bounty](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/c/news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/mengziran2026-source/makefun-news-image-20261203/rank.svg)](https://make.fun/c/news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/mengziran2026-source/makefun-news-image-20261203/reward.svg)](https://make.fun/c/news-image-20261203)

An entry for make.fun's bounty [Sum up 3 December's world news in one image](https://make.fun/c/news-image-20261203):
a program that writes one picture of Thursday 3 December 2026 to `/output/entry.png`.

![the entry: a front page of 3 December 2026](entry.png)

## The picture

One 1024×1024 front page, laid out as a newspaper would lay out a single day: the date across the
masthead, then a lead story and four cards, then a strip of four briefs — nine stories from Europe,
the Middle East, South Asia, the United States, Africa and the climate, all of 3 December 2026.

| | story |
|---|---|
| **Lead** | Bitcoin fell 14% to $50,861, its lowest since August 2024, and the crypto market slipped under $2 trillion, after the NSA warned of “a significant threat” to some encryption and eight tech companies — OpenAI, Anthropic, Apple, Microsoft, Google, Amazon, Cloudflare, Oracle — urged a swift move to post-quantum standards. |
| **Kyiv · Ukraine** | A Russian drone strike set a shopping mall in Obolon alight: five killed, 29 hurt, 15,000 homes without power; German and British diplomatic buildings had been damaged that week. |
| **Riyadh · Saudi Arabia** | A Houthi missile was intercepted over the capital; shrapnel hit an Olaya office tower and hurt four. The group said it struck four targets in the kingdom; Brent fell 2.5% to $92. |
| **New Delhi · India** | The Rajya Sabha passed the 132nd Amendment, 177–65: the Lok Sabha grows by half to 850 seats, a third reserved for women, the electoral map redrawn on the 2011 census. Protests allege gerrymandering. |
| **Washington · United States** | Jensen Huang, in Nvidia's first public Senate hearing on chip exports, denied diverting chips to China and blamed complex supply chains; the stock closed 0.8% lower. |
| **Oslo** | Norway's Labour Party refused the Nobel committee chair a second term — a first in the prize's 125 years. |
| **Gaza** | Winter storms flooded more than 2,800 shelters; a five-year-old drowned in Al-Qarara. |
| **Nyala · Sudan** | A drone hit a UN humanitarian guesthouse in South Darfur with staff inside; all were unhurt. |
| **Geneva** | The WMO called this the strongest El Niño since 1950, near-certain to run to March 2027. |

Every figure is as the day's wires and papers reported it (Reuters, AP, AFP, Xinhua, The Guardian,
Bloomberg, WMO). Nothing in the page is invented, and no story is drawn from a day before 3 December
2026.

## Running it

Node 22.18 or later, standard library only, no network:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

In the grader it writes `/output/entry.png`. `main.ts` reads `entry.png`, checks that the bytes are a
whole PNG — signature, every chunk's CRC, IHDR, an IDAT, IEND last — that they are within the gate's
limits (1 MiB, 1024×1024), and that their sha256 is still the digest pinned in the source, then writes
them unchanged. So the file the judge sees is byte for byte the picture in this repository, and two
runs write the same bytes. A changed or damaged picture stops the run with exit code 1 instead of
being published.

## How the picture was made

`design/poster.html` is the page: hand-written HTML and CSS, set in Fraunces, Inter and IBM Plex Mono,
with the icons drawn as inline SVG. It is rendered once at 1024×1024 in headless Chrome and reduced to
a 128-colour palette, which keeps the flat colours exact and the file at 60 KB:

```
google-chrome --headless --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1024,1024 --screenshot=entry.png design/poster.html
convert entry.png -strip -colors 128 -define png:compression-level=9 entry.png
```

The rendering needs those three fonts installed; the committed `entry.png` is the result, and the
program ships it rather than drawing it at run time.

## Licence

MIT — see [LICENSE](LICENSE). The picture is original work made for this entry.

`.makefun/owner.json` names the make.fun wallet this repository belongs to, as the bounty's
ownership check asks: a public wallet address, no key of any kind.

# media-gen

**Default generator: Takumi.** All X media post images (carousels, charts, bingo, terminal cards, memes) are made with:

    python3 media-gen/make.py media-gen/specs/<post>.json            # one post -> media/posts
    python3 media-gen/make.py media-gen/specs/ -o /tmp/out           # every spec in a folder

No flag is needed. The renderer is Takumi (HTML/CSS to PNG, no browser) in `takumi/` (`npm install` runs on first use). Jake chose this look on Dec 10 2026.

## Spec types (`specs/*.json`)
- `carousel`: `slides: [{kicker, blocks:[{t, w:'xb'|'md', s, c, gap}], bullets, dark}]`, 1080x1350. A first `xb` block starting `N. ` becomes the big orange numeral.
- `bars`, `hbars`, `quadrant`, `line`, `venn`: 1080x1080 joke charts (no invented numbers, keep the "not to scale" / "vibes" stamp).
- `bingo` (`cells` x9), `terminal` (`kind: changelog|greentext`).
- `meme`: `template` (blank in `templates/`, else fetched from memegen.link), `boxes:[{t, box:[x,y,w,h] as fractions, font:'anton'|'inter', color, stroke, upper, rot}]`, optional `panel` (white text panel `top`/`left`). Real blanks only, no AI-generated images.
Output: carousels `<id>-N.png`, others `<id>.png`, memes `<id>.jpg`. Specs in `specs/` are named `tk-<old name>`; `specs/_index.json` maps each spec to its x_posts row and the old files.

## Re-render the queue
`python3 media-gen/regen_queue.py` renders `specs/`, then rewrites only the `media` jsonb of rows that are not pushed/posted (alt text unchanged).

## Deprecated
`lib.py`, `slides.py`, `memes.py`, `memes2.py`, `gen_all.py`, `gen_batch2.py`, `carousel_rebuild.py` (PIL/matplotlib). Kept for history only; do not use for new posts.
Rules: no em dashes, no customer names, no made-up figures, captions must sound like Jake (never a bare title for the graphic).

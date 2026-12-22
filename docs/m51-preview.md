# M51 local preview

Run `uv run scripts/m51.py` before starting `pnpm dev` or building with
`pnpm build`. The first run needs the pinned Python packages. The model uses the
existing Hubble mosaic at `public/pictures/hubble/heic0506a.webp`. It needs no
additional astronomical data. Vite discovers the generated files in
`.cache/m51-model` at build time. They are local build products and are ignored by Git.
A build without the files retains the previous M51 renderer.

Open Whirlpool (M51), choose **Zoom to galaxy**, then try **Face-on**, zoom
towards the nucleus and drag through **Edge-on**. **From Earth** restores the
original orientation. Compare the arm knots as the companion moves behind them.
The globe container's `data-stellar-count` reports the loaded star points.

| File      | Approximate download | Contents                                                               |
| --------- | -------------------: | ---------------------------------------------------------------------- |
| field.bin |              3.01 MB | 234,788 stellar groups, 94,189 bright features and 79,833 dust samples |
| stars.bin |              2.04 MB | 704,364 star positions relative to the groups                          |
| deep.bin  |              4.75 MB | 1,643,516 more positions for larger screens                            |

At load time a viewport with a short side of at most 740 CSS pixels skips
the last file. A worker decompresses each file, expands the offsets and
assigns reproducible stellar brightness and colour variations. The GPU
estimates dust absorption from the current direction before drawing the light.
A missing detail file leaves the previous level visible.

The mosaic constrains projected brightness, colour and the locations of knots
and dust lanes. The split between the overlapping galaxies, nuclear separation,
disc thickness, warps and individual star positions are illustrative. The
renderer approximates each line of sight with a single mean dust depth, so
overlapping dust layers lose contrast near edge-on.

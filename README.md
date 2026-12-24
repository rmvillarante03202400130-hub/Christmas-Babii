# 🎄 Pixel Christmas Gift

A tiny pixel-art Christmas game: a girl opens gifts that get **bigger and bigger**.
Every gift is a **memory of us**, and music plays the whole time.

## Project structure

```
├── assets
│   ├── music        ← your .mp3 files (see assets/music/README.txt)
│   └── photos       ← photo1.jpg … photo7.jpg (see assets/photos/README.txt)
├── config.js        ← names, gifts, messages, songs  (the file you edit)
├── game.js          ← the game itself (scene, animations, music player)
├── index.html       ← the page
├── README.md
└── styles.css       ← pixel look & feel
```

## How to run

1. Put your files in `assets/music/` and `assets/photos/` (names below).
2. Open `index.html` in a browser.
   *Best:* use **VS Code → Live Server** (right-click `index.html` → "Open with Live Server"),
   or any static host (GitHub Pages, Netlify, …).
3. Tap **START**. Music begins automatically (browsers only allow sound after a tap).

> Photos show in pixel-art style. When the project runs from a server (Live Server / hosting),
> they also get a retro colour palette; tapping a photo shows the original.

## What to edit (config.js)

| Setting | What it does |
|---|---|
| `herName`, `yourName` | Used in the title, hints and the final message. `{her}` / `{you}` also work inside any text. |
| `playlist` | Songs that play in the background, one after another, looping. `[]` = built-in chiptune carols. |
| `gifts` | One entry per gift: `title`, `text`, `img`, and optional `song` + `songTitle` (no dates or months are shown). **First = smallest gift, last = biggest gift.** |
| `finale` | The Merry Christmas message after the last gift. |

You can have 4–8 gifts. Add or remove entries in `gifts` and the game adapts (more gifts = smaller boxes).

## Default song plan

Each gift plays its own song while the memory is open (the background playlist pauses, then resumes).
These are placeholders, so change them to whatever fits your memory:

| # | Message starts with | Photo | Song |
|---|---|---|---|
| 1 | "Merry Christmas, my love; among all the blessings…" | `photo1.jpg` | Tingin |
| 2 | "May your heart bloom with happiness…" | `photo2.jpg` | Diwata |
| 3 | "Merry Christmas, my dearest; if I could make a thousand wishes…" | `photo3.jpg` | Stuck_with_U |
| 4 | "You are my answered prayer…" | `photo4.jpg` | Shape of My Heart |
| 5 | "May this Christmas remind you how deeply you are loved…" | `photo5.jpg` | Love_Me_Like_You |
| 6 | "Merry Christmas, my babii…" | `photo6.jpg` | I Wanna Be Yours |
| 7 | "And above all, my love…" (the biggest gift) | `photo7.jpg` | O Kay Saya - Seth Yuri |
| – | *Background playlist* | – | Labyu Langga, Maria Clara, Natataranta, Sexy Lady, To the Bone |

File names in `config.js` must match the real file names **exactly** (spaces, capitals, underscores).

## How it plays

- Gifts must be opened in order, from the smallest to the biggest (only the glowing one opens).
- After a gift is opened, she can tap it again anytime to re-read the memory.
- Her progress is saved in the browser. The **↻ AGAIN** button on the last screen starts over.
- ♪ button (top right) mutes everything.

## Troubleshooting

- **No sound:** make sure she tapped START first, the volume is up, and the file names match `config.js`.
  If no music file can be found, the built-in carols play instead.
- **A photo shows a pixel heart instead:** the file is missing or the name/case doesn't match
  (`photo1.jpg` ≠ `Photo1.JPG` on most servers).
- **Want to see the first-time experience again:** press **↻ AGAIN**, or clear the site data in your browser.

## Credits

The built-in fallback carols (Jingle Bells, We Wish You a Merry Christmas) are public-domain melodies
played with a tiny chiptune synthesizer. The songs in `assets/music/` are yours; please only use music
you have the right to use.

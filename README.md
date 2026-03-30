# Video.js HLS & DASH Player

A production-ready, embeddable Video.js player for HLS and DASH adaptive streaming. Single HTML file, zero build step, zero dependencies beyond CDN scripts.

Drop it into your video folder. Serve it. Done.

## Features

- **Auto device detection** — HLS on Apple devices, DASH everywhere else
- **Adaptive quality selector** — ABR by default, manual override available
- **Subtitle tracks** — Auto-discovered from manifest (with HLS fallback parsing)
- **Seek-bar thumbnail previews** — VTT sprite-based thumbnails on hover
- **Hover preview video** — Short preview plays before the main video starts
- **Poster image** — Display frame before playback
- **DASH-to-HLS fallback** — If DASH fails, automatically retries with HLS
- **Keyboard shortcuts** — Space/K (play/pause), F (fullscreen), M (mute), arrows (seek/volume), C (subtitles)
- **Responsive design** — Works on desktop and mobile

## Quick Start

1. **Convert your video** to multi-resolution HLS & DASH (see [DASH/HLS Packager](https://roncodev.com))

2. **Copy `index.html`** into the output folder:

```
your-video/
  index.html          <-- this player
  master.m3u8         <-- HLS manifest
  manifest.mpd        <-- DASH manifest
  240p/
  360p/
  720p/
  1080p/
  subtitles/
    english.vtt
    spanish.vtt
  thumbnails/
    thumbnails.vtt
    thumb_0001.jpg
  poster/
    hd_image.jpg
  preview/
    preview.mp4
```

3. **Serve it** with any HTTP server:

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .

# Or upload to S3, R2, Nginx, Apache, etc.
```

4. **Open** `http://localhost:8000` — the player auto-detects the best format and starts playing.

## Configuration

Edit the `CONFIG` object at the top of the `<script>` section:

```js
var CONFIG = {
    hlsManifest:  'master.m3u8',       // HLS manifest path
    dashManifest: 'manifest.mpd',       // DASH manifest path
    poster:       'poster/hd_image.jpg', // Poster image
    previewVideo: 'preview/preview.mp4', // Hover preview (null to disable)
    thumbnailsVtt: 'thumbnails/thumbnails.vtt', // Seek thumbnails (null to disable)
    playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2] // Speed options
};
```

## Embedding in Your Site

To embed the player in an existing page instead of using it standalone:

1. Copy the `<link>` tags, `<style>` block, and `<script>` tags into your page
2. Copy the `.player-wrapper` HTML block where you want the player
3. Adjust `CONFIG` paths to point to your video files (absolute or relative URLs)

Example with a CDN:

```js
var CONFIG = {
    hlsManifest:  'https://cdn.example.com/videos/my-video/master.m3u8',
    dashManifest: 'https://cdn.example.com/videos/my-video/manifest.mpd',
    poster:       'https://cdn.example.com/videos/my-video/poster/hd_image.jpg',
    previewVideo: 'https://cdn.example.com/videos/my-video/preview/preview.mp4',
    thumbnailsVtt: 'https://cdn.example.com/videos/my-video/thumbnails/thumbnails.vtt',
    playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2]
};
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` / `K` | Play / Pause |
| `F` | Toggle fullscreen |
| `M` | Mute / Unmute |
| `←` / `→` | Seek -5s / +5s |
| `↑` / `↓` | Volume up / down |
| `C` | Toggle subtitles |

## How It Differs from videojs-hls-dash-demo

This is the **production** player. The [demo](https://github.com/AurimarL/videojs-hls-dash-demo) is for **testing and education**.

| | Demo | This Player |
|---|---|---|
| URL input bar | Yes | No |
| Format tabs (Auto/HLS/DASH) | Yes | No |
| Status log | Yes | No |
| Info cards | Yes | No |
| Mismatch detection | Yes | No (auto-detect only) |
| Quality selector | Yes | Yes |
| Subtitles | Yes | Yes |
| Thumbnail seek preview | Yes | Yes |
| Hover preview video | Yes | Yes |
| Poster image | Yes | Yes |
| DASH-to-HLS fallback | Yes | Yes |
| Keyboard shortcuts | Yes | Yes |

## Browser Support

| Browser | Format Used |
|---------|------------|
| Chrome, Firefox, Edge | DASH (via dash.js + MSE) |
| Safari (macOS) | HLS (native) |
| iOS Safari | HLS (native) |
| Chrome on iOS | HLS (native, iOS requirement) |

## Libraries Used

- [Video.js 8.x](https://videojs.com) — Core player
- [dash.js](https://github.com/Dash-Industry-Forum/dash.js) — DASH playback engine
- [videojs-contrib-dash](https://github.com/videojs/videojs-contrib-dash) — Bridges dash.js into Video.js
- [videojs-vtt-thumbnails](https://github.com/benvanik/videojs-vtt-thumbnails) — Seek-bar thumbnail previews

All loaded from CDN. No npm install needed.

## License

MIT

---

Made by [RoncoDev](https://roncodev.com)

This player is free. The tool that generates everything it plays — multi-resolution video, thumbnails, subtitles, preview — is **[DASH/HLS Packager](https://roncodev.com)**.

[Live Demo](https://roncodev.com/demo) | [Download](https://roncodev.com/download)

# Video.js HLS & DASH Player

A production-ready, embeddable Video.js player for HLS and DASH adaptive streaming. Zero build step, zero npm install.

**[Live Demo](https://roncojhon.github.io/hls-dash-video-player/)**

**Two ways to use it:**

```html
<!-- Option A: Web Component (easiest) -->
<script src="https://cdn.jsdelivr.net/gh/RoncoJhon/videojs-hls-dash-player/player.js"></script>
<hls-dash-player base-url="https://cdn.example.com/videos/my-video/"></hls-dash-player>

<!-- Option B: Standalone HTML (full control) -->
<!-- Copy index.html into your video folder and serve it -->
```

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
    baseUrl: './',
    playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2]
};
```

That's it. The player derives all paths from `baseUrl` using the standard folder structure:

| Path | Derived as |
| --- | --- |
| HLS manifest | `baseUrl/master.m3u8` |
| DASH manifest | `baseUrl/manifest.mpd` |
| Poster image | `baseUrl/poster/hd_image.jpg` |
| Preview video | `baseUrl/preview/preview.mp4` |
| Thumbnail sprites | `baseUrl/thumbnails/thumbnails.vtt` |

Use `'./'` (default) when `index.html` lives inside the video folder. Use a full URL when hosting remotely.

### Custom folder structure

If your files don't follow the standard layout (e.g., you used FFmpeg, Shaka Packager, or Bento4 with different naming), override individual paths in CONFIG:

```js
var CONFIG = {
    baseUrl: './',

    // Override any path that differs from the defaults
    hlsManifest:   'index.m3u8',       // default: baseUrl/master.m3u8
    dashManifest:  'stream.mpd',       // default: baseUrl/manifest.mpd
    poster:        'thumb.jpg',        // default: baseUrl/poster/hd_image.jpg
    previewVideo:  null,               // set null to disable hover preview
    thumbnailsVtt: null,               // set null to disable seek thumbnails

    playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2]
};
```

Override paths can be relative (to the HTML file) or absolute URLs. Any path you don't override uses the `baseUrl` default. Setting a path to `null` disables that feature.

**Common examples:**

FFmpeg output with flat structure:

```js
var CONFIG = {
    baseUrl: './',
    hlsManifest:  'playlist.m3u8',
    dashManifest: 'dash.mpd',
    poster:       'poster.jpg',
    previewVideo: null,
    thumbnailsVtt: null
};
```

Shaka Packager output:

```js
var CONFIG = {
    baseUrl: './',
    hlsManifest:  'h264.m3u8',
    dashManifest: 'h264.mpd',
    poster:       'poster.jpg',
    previewVideo: null,
    thumbnailsVtt: null
};
```

Bento4 output:

```js
var CONFIG = {
    baseUrl: './output/',
    dashManifest: 'stream.mpd',
    poster:       null,
    previewVideo: null,
    thumbnailsVtt: null
};
```

## Embedding in Your Site

There are two ways to embed the player in an existing page. **Choose one:**

---

### Option A — Web Component (easiest)

One script, one tag. The component loads all libraries automatically:

```html
<script src="https://cdn.jsdelivr.net/gh/RoncoJhon/videojs-hls-dash-player/player.js"></script>

<hls-dash-player base-url="https://cdn.example.com/videos/my-video/"></hls-dash-player>
```

That's it. No other CSS, script, or link tags needed.

#### Attributes

| Attribute | Description | Default |
| --- | --- | --- |
| `base-url` | Base URL for the video folder | `'./'` |
| `hls-manifest` | Override HLS manifest path | `baseUrl/master.m3u8` |
| `dash-manifest` | Override DASH manifest path | `baseUrl/manifest.mpd` |
| `poster` | Override poster image path | `baseUrl/poster/hd_image.jpg` |
| `preview-video` | Override preview video path | `baseUrl/preview/preview.mp4` |
| `thumbnails-vtt` | Override thumbnails VTT path | `baseUrl/thumbnails/thumbnails.vtt` |
| `playback-rates` | Comma-separated speed options | `0.5,0.75,1,1.25,1.5,2` |
| `no-preview` | Disable hover preview video | — |
| `no-thumbnails` | Disable seek-bar thumbnails | — |
| `no-poster` | Disable poster image | — |
| `no-keyboard` | Disable keyboard shortcuts | — |

#### Reactive attributes

Changing any attribute reloads the player automatically:

```js
var player = document.querySelector('hls-dash-player');

// Switch to a different video
player.setAttribute('base-url', '/videos/another-video/');

// Or use the JS API
player.loadVideo({
    baseUrl: '/videos/another-video/',
    noPreview: true
});
```

#### Custom folder structure (web component)

```html
<hls-dash-player
    base-url="./"
    hls-manifest="index.m3u8"
    dash-manifest="stream.mpd"
    poster="thumb.jpg"
    no-preview
    no-thumbnails
></hls-dash-player>
```

#### Multiple players on one page

Each `<hls-dash-player>` is an independent instance — no ID conflicts:

```html
<hls-dash-player base-url="/videos/intro/"></hls-dash-player>
<hls-dash-player base-url="/videos/tutorial/"></hls-dash-player>
```

---

### Option B — Manual HTML (full control)

Copy these four pieces from `index.html` into your page. This gives you full control over the CSS, HTML structure, and player logic.

#### Step 1 — CSS (in your `<head>`)

```html
<!-- Video.js CSS -->
<link href="https://vjs.zencdn.net/8.10.0/video-js.css" rel="stylesheet">

<!-- VTT Thumbnails Plugin CSS (seek-bar previews) -->
<link href="https://cdn.jsdelivr.net/npm/videojs-vtt-thumbnails@0.0.13/dist/videojs-vtt-thumbnails.css" rel="stylesheet">
```

Then copy the entire `<style>` block from `index.html` into your `<head>` (or into your own stylesheet). It contains styles for the player wrapper, quality selector, quality badge, and thumbnail previews.

#### Step 2 — Player HTML (where you want the video)

```html
<div class="player-wrapper" id="player-wrapper">
    <!-- Preview video (hover to preview before playing) -->
    <video id="preview-video" class="preview-video"
           muted loop playsinline preload="auto"></video>

    <!-- Main player -->
    <video id="video-player"
           class="video-js vjs-default-skin vjs-big-play-centered"
           controls preload="auto">
        <p class="vjs-no-js">
            Please enable JavaScript and use a browser that
            <a href="https://videojs.com/html5-video-support/" target="_blank">supports HTML5 video</a>.
        </p>
    </video>
    <div id="quality-badge" class="quality-badge">Auto</div>
</div>
```

#### Step 3 — Scripts (before `</body>`)

```html
<!-- Video.js Core -->
<script src="https://vjs.zencdn.net/8.10.0/video.min.js"></script>

<!-- dash.js 4.7.4 — DASH playback engine -->
<script src="https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js"></script>

<!-- videojs-contrib-dash — Bridges dash.js into Video.js -->
<script src="https://cdn.jsdelivr.net/npm/videojs-contrib-dash@5.1.1/dist/videojs-dash.min.js"></script>

<!-- VTT Thumbnails — Seek-bar thumbnail previews -->
<script src="https://cdn.jsdelivr.net/npm/videojs-vtt-thumbnails@0.0.13/dist/videojs-vtt-thumbnails.min.js"></script>
```

#### Step 4 — CONFIG + Player Logic (after the scripts above)

Copy the entire `<script>` block from `index.html`, then edit the CONFIG at the top:

```html
<script>
(function () {
    'use strict';

    var CONFIG = {
        baseUrl: 'https://cdn.example.com/videos/my-video/',
        playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2]
    };

    // ... rest of the player logic (copy as-is from index.html) ...
})();
</script>
```

That's all four pieces. The player is fully self-contained — no npm install, no build step.

---

### Content Security Policy (CSP)

Most websites don't use CSP and need no extra configuration. If your site has a strict Content Security Policy, add these domains to your `script-src` and `style-src` directives:

```text
cdn.jsdelivr.net vjs.zencdn.net cdn.dashjs.org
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

This is the **production** player. The [demo](https://github.com/RoncoJhon/videojs-hls-dash-demo) is for **testing and education**.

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

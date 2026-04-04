/**
 * <hls-dash-player> Web Component
 *
 * A production-ready, embeddable Video.js player for HLS and DASH streams.
 * Single script include, zero build step.
 *
 * Usage:
 *   <script src="player.js"></script>
 *   <hls-dash-player base-url="./"></hls-dash-player>
 *
 * Attributes:
 *   base-url        — Base URL for the video folder (default: './')
 *   hls-manifest    — Override HLS manifest path (default: baseUrl/master.m3u8)
 *   dash-manifest   — Override DASH manifest path (default: baseUrl/manifest.mpd)
 *   poster          — Override poster image path (default: baseUrl/poster/hd_image.jpg)
 *   preview-video   — Override preview video path (default: baseUrl/preview/preview.mp4)
 *   thumbnails-vtt  — Override thumbnails VTT path (default: baseUrl/thumbnails/thumbnails.vtt)
 *   playback-rates  — Comma-separated speed options (default: '0.5,0.75,1,1.25,1.5,2')
 *   no-preview      — Disable hover preview video
 *   no-thumbnails   — Disable seek-bar thumbnails
 *   no-poster       — Disable poster image
 *   no-keyboard     — Disable keyboard shortcuts
 *
 * Reactive: changing any attribute reloads the player with the new config.
 *
 * License: MIT
 * Source: https://github.com/RoncoJhon/videojs-hls-dash-player
 */
(function () {
    'use strict';

    // ====================================================================
    // CDN LIBRARY LOADER
    // ====================================================================

    // Pinned versions — primary CDN (jsdelivr), fallback CDN where available
    var LIBS = {
        css: [
            {
                id: 'videojs-css',
                primary: 'https://cdn.jsdelivr.net/npm/video.js@8.10.0/dist/video-js.css',
                fallback: 'https://vjs.zencdn.net/8.10.0/video-js.css'
            },
            {
                id: 'vtt-thumbnails-css',
                primary: 'https://cdn.jsdelivr.net/npm/videojs-vtt-thumbnails@0.0.13/dist/videojs-vtt-thumbnails.css',
                fallback: null
            }
        ],
        js: [
            {
                id: 'videojs',
                primary: 'https://cdn.jsdelivr.net/npm/video.js@8.10.0/dist/video.min.js',
                fallback: 'https://vjs.zencdn.net/8.10.0/video.min.js',
                check: function () { return typeof videojs !== 'undefined'; }
            },
            {
                id: 'dashjs',
                primary: 'https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js',
                fallback: 'https://cdn.dashjs.org/v4.7.4/dash.all.min.js',
                check: function () { return typeof dashjs !== 'undefined'; }
            },
            {
                id: 'videojs-contrib-dash',
                primary: 'https://cdn.jsdelivr.net/npm/videojs-contrib-dash@5.1.1/dist/videojs-dash.min.js',
                fallback: null,
                check: function () { return typeof videojs !== 'undefined' && videojs.getTech && videojs.getTech('Html5') && typeof videojs.getTech('Html5').prototype.handleSource !== 'undefined'; }
            },
            {
                id: 'videojs-vtt-thumbnails',
                primary: 'https://cdn.jsdelivr.net/npm/videojs-vtt-thumbnails@0.0.13/dist/videojs-vtt-thumbnails.min.js',
                fallback: null,
                check: function () { return typeof videojs !== 'undefined' && videojs.getPlugin && videojs.getPlugin('vttThumbnails'); }
            }
        ]
    };

    // Track global load state so multiple <hls-dash-player> elements share one set of libs
    var libsLoadPromise = null;

    function loadCSS(url) {
        return new Promise(function (resolve, reject) {
            // Check if already loaded
            var existing = document.querySelector('link[href="' + url + '"]');
            if (existing) { resolve(); return; }

            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = url;
            link.onload = resolve;
            link.onerror = reject;
            document.head.appendChild(link);
        });
    }

    function loadScript(url) {
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = url;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    function loadScriptWithFallback(lib) {
        if (lib.check && lib.check()) {
            return Promise.resolve();
        }
        return loadScript(lib.primary).catch(function () {
            if (lib.fallback) {
                return loadScript(lib.fallback);
            }
            return Promise.reject(new Error('Failed to load ' + lib.id));
        });
    }

    function loadCSSWithFallback(lib) {
        return loadCSS(lib.primary).catch(function () {
            if (lib.fallback) {
                return loadCSS(lib.fallback);
            }
            return Promise.reject(new Error('Failed to load ' + lib.id));
        });
    }

    function loadAllLibs() {
        if (libsLoadPromise) return libsLoadPromise;

        libsLoadPromise = Promise.all(
            LIBS.css.map(function (lib) { return loadCSSWithFallback(lib); })
        ).then(function () {
            // JS must load sequentially — each depends on the previous
            var chain = Promise.resolve();
            LIBS.js.forEach(function (lib) {
                chain = chain.then(function () { return loadScriptWithFallback(lib); });
            });
            return chain;
        });

        return libsLoadPromise;
    }

    // ====================================================================
    // PLAYER STYLES (injected once, scoped by class prefix)
    // ====================================================================

    var stylesInjected = false;

    function injectPlayerStyles() {
        if (stylesInjected) return;
        stylesInjected = true;

        var style = document.createElement('style');
        style.textContent = [
            'hls-dash-player {',
            '    display: block; width: 100%; height: 100%;',
            '}',
            '.hdp-wrapper {',
            '    width: 100%; height: 100%; position: relative; background: #000; min-height: 200px;',
            '}',
            '.hdp-wrapper .preview-video {',
            '    position: absolute; top: 0; left: 0; width: 100%; height: 100%;',
            '    object-fit: contain; z-index: 5; opacity: 0;',
            '    transition: opacity 0.3s ease; pointer-events: none; background: #000;',
            '}',
            '.hdp-wrapper .preview-video.active { opacity: 1; }',
            '.hdp-wrapper.playing .preview-video { display: none; }',
            '.hdp-wrapper .video-js { width: 100%; height: 100%; }',
            '.hdp-wrapper .vjs-vtt-thumbnail-display {',
            '    position: absolute !important; pointer-events: none !important;',
            '    border: 2px solid #fff !important; border-radius: 4px !important;',
            '    box-shadow: 0 4px 12px rgba(0,0,0,0.5) !important;',
            '    background-size: cover !important; background-position: center !important;',
            '    width: 160px !important; height: 90px !important; bottom: 50px !important;',
            '}',
            '.hdp-wrapper .vjs-big-play-button {',
            '    left: 50%; top: 50%; transform: translate(-50%,-50%); margin: 0;',
            '    border-radius: 50%; width: 72px; height: 72px; line-height: 72px;',
            '    font-size: 36px; border: none;',
            '    background: rgba(255,255,255,0.15); backdrop-filter: blur(8px);',
            '}',
            '.hdp-wrapper .video-js:hover .vjs-big-play-button {',
            '    background: rgba(255,255,255,0.25);',
            '}',
            '.hdp-wrapper .vjs-quality-container {',
            '    display: flex; align-items: center; position: relative;',
            '}',
            '.hdp-wrapper .vjs-quality-btn {',
            '    background: transparent; border: none; color: #fff; cursor: pointer;',
            '    padding: 0 10px; height: 100%; font-size: 11px; font-weight: bold;',
            '    display: flex; align-items: center;',
            '}',
            '.hdp-wrapper .vjs-quality-btn:hover { background: rgba(255,255,255,0.1); }',
            '.hdp-wrapper .quality-label {',
            '    background: rgba(255,255,255,0.2); padding: 3px 6px;',
            '    border-radius: 3px; font-size: 10px;',
            '}',
            '.hdp-wrapper .vjs-quality-menu {',
            '    position: absolute; bottom: 100%; right: 0;',
            '    background: rgba(28,28,28,0.95); border-radius: 4px;',
            '    min-width: 100px; box-shadow: 0 4px 12px rgba(0,0,0,0.5);',
            '    z-index: 1000; margin-bottom: 5px; display: none;',
            '}',
            '.hdp-wrapper .quality-option {',
            '    padding: 8px 16px; cursor: pointer; font-size: 13px;',
            '    color: #fff; white-space: nowrap; transition: background 0.15s;',
            '}',
            '.hdp-wrapper .quality-option:hover { background: rgba(255,255,255,0.1); }',
            '.hdp-wrapper .quality-option.selected { background: rgba(115,133,159,0.5); }',
            '.hdp-wrapper .quality-badge {',
            '    position: absolute; top: 10px; right: 10px;',
            '    background: rgba(0,0,0,0.7); color: #10b981;',
            '    padding: 4px 10px; border-radius: 4px; font-size: 12px;',
            '    font-weight: 600; z-index: 100; pointer-events: none;',
            '}'
        ].join('\n');
        document.head.appendChild(style);
    }

    // ====================================================================
    // UNIQUE ID GENERATOR (multiple players on one page)
    // ====================================================================
    var instanceCounter = 0;

    // ====================================================================
    // DEVICE DETECTION
    // ====================================================================
    function isAppleDevice() {
        var ua = navigator.userAgent;
        var isIOS = /iPhone|iPad|iPod/.test(ua);
        var isMacSafari = /Macintosh/.test(ua)
            && /Safari/.test(ua)
            && !/Chrome|Chromium|CriOS|Edg|Brave/.test(ua);
        return isIOS || isMacSafari;
    }

    function getBestFormat() {
        return isAppleDevice() ? 'hls' : 'dash';
    }

    var MIME = {
        hls:  'application/x-mpegURL',
        dash: 'application/dash+xml'
    };

    // ====================================================================
    // WEB COMPONENT DEFINITION
    // ====================================================================
    var HlsDashPlayer = /** @class */ (function () {

        function HlsDashPlayerElement() {
            var el = Reflect.construct(HTMLElement, [], HlsDashPlayerElement);
            el._player = null;
            el._instanceId = 'hdp-' + (++instanceCounter);
            el._hasStartedPlaying = false;
            el._hasFallenBack = false;
            el._currentFormat = null;
            el._hlsQualityLevels = null;
            el._dashQualities = [];
            el._qualityContainer = null;
            el._qualityMenu = null;
            el._qualityMenuVisible = false;
            el._initialized = false;
            el._docClickHandler = null;
            return el;
        }

        HlsDashPlayerElement.prototype = Object.create(HTMLElement.prototype);
        HlsDashPlayerElement.prototype.constructor = HlsDashPlayerElement;

        Object.defineProperty(HlsDashPlayerElement, 'observedAttributes', {
            get: function () {
                return [
                    'base-url', 'hls-manifest', 'dash-manifest', 'poster',
                    'preview-video', 'thumbnails-vtt', 'playback-rates',
                    'no-preview', 'no-thumbnails', 'no-poster', 'no-keyboard'
                ];
            }
        });

        // ----------------------------------------------------------------
        // PATHS — Resolve from attributes
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._getPaths = function () {
            var baseUrl = (this.getAttribute('base-url') || './').replace(/\/?$/, '/');
            var noPreview = this.hasAttribute('no-preview');
            var noThumbnails = this.hasAttribute('no-thumbnails');
            var noPoster = this.hasAttribute('no-poster');

            return {
                hlsManifest:  this.getAttribute('hls-manifest')   || baseUrl + 'master.m3u8',
                dashManifest: this.getAttribute('dash-manifest')  || baseUrl + 'manifest.mpd',
                poster:       noPoster     ? null : (this.getAttribute('poster')         || baseUrl + 'poster/hd_image.jpg'),
                previewVideo: noPreview    ? null : (this.getAttribute('preview-video')  || baseUrl + 'preview/preview.mp4'),
                thumbnailsVtt: noThumbnails ? null : (this.getAttribute('thumbnails-vtt') || baseUrl + 'thumbnails/thumbnails.vtt')
            };
        };

        HlsDashPlayerElement.prototype._getPlaybackRates = function () {
            var attr = this.getAttribute('playback-rates');
            if (!attr) return [0.5, 0.75, 1, 1.25, 1.5, 2];
            return attr.split(',').map(function (s) { return parseFloat(s.trim()); }).filter(function (n) { return !isNaN(n); });
        };

        // ----------------------------------------------------------------
        // LIFECYCLE — Connected
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype.connectedCallback = function () {
            var self = this;
            injectPlayerStyles();

            this._buildDOM();

            loadAllLibs().then(function () {
                self._initPlayer();
            }).catch(function (err) {
                console.error('[hls-dash-player] Failed to load libraries:', err);
            });
        };

        // ----------------------------------------------------------------
        // LIFECYCLE — Disconnected
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype.disconnectedCallback = function () {
            if (this._player) {
                this._player.dispose();
                this._player = null;
            }
            if (this._docClickHandler) {
                document.removeEventListener('click', this._docClickHandler);
                this._docClickHandler = null;
            }
            if (this._keydownHandler) {
                document.removeEventListener('keydown', this._keydownHandler);
                this._keydownHandler = null;
            }
            this._initialized = false;
        };

        // ----------------------------------------------------------------
        // LIFECYCLE — Attribute Changed
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype.attributeChangedCallback = function (name) {
            if (!this._initialized) return;

            // Playback-rates only affects future player init, not worth a reload
            if (name === 'playback-rates') return;

            // no-keyboard just toggles the handler
            if (name === 'no-keyboard') {
                this._updateKeyboardHandler();
                return;
            }

            // All other attribute changes: reload the stream
            this._reloadStream();
        };

        // ----------------------------------------------------------------
        // PUBLIC API — loadVideo()
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype.loadVideo = function (config) {
            if (config.baseUrl !== undefined) this.setAttribute('base-url', config.baseUrl);
            if (config.hlsManifest !== undefined) this.setAttribute('hls-manifest', config.hlsManifest);
            if (config.dashManifest !== undefined) this.setAttribute('dash-manifest', config.dashManifest);
            if (config.poster !== undefined) this.setAttribute('poster', config.poster);
            if (config.previewVideo !== undefined) this.setAttribute('preview-video', config.previewVideo);
            if (config.thumbnailsVtt !== undefined) this.setAttribute('thumbnails-vtt', config.thumbnailsVtt);
            if (config.noPreview !== undefined) this._toggleBoolAttr('no-preview', config.noPreview);
            if (config.noThumbnails !== undefined) this._toggleBoolAttr('no-thumbnails', config.noThumbnails);
            if (config.noPoster !== undefined) this._toggleBoolAttr('no-poster', config.noPoster);
            // attributeChangedCallback triggers _reloadStream automatically
        };

        HlsDashPlayerElement.prototype._toggleBoolAttr = function (name, value) {
            if (value) {
                this.setAttribute(name, '');
            } else {
                this.removeAttribute(name);
            }
        };

        // ----------------------------------------------------------------
        // DOM CONSTRUCTION
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._buildDOM = function () {
            var paths = this._getPaths();
            var videoId = this._instanceId + '-video';
            var previewId = this._instanceId + '-preview';

            this.innerHTML = '';

            var wrapper = document.createElement('div');
            wrapper.className = 'hdp-wrapper';
            wrapper.id = this._instanceId + '-wrapper';

            // Preview video
            var preview = document.createElement('video');
            preview.id = previewId;
            preview.className = 'preview-video';
            preview.muted = true;
            preview.loop = true;
            preview.playsInline = true;
            preview.setAttribute('playsinline', '');
            preview.preload = 'auto';
            if (paths.poster) preview.poster = paths.poster;
            if (paths.previewVideo) {
                var source = document.createElement('source');
                source.src = paths.previewVideo;
                source.type = 'video/mp4';
                preview.appendChild(source);
            } else {
                preview.style.display = 'none';
            }
            wrapper.appendChild(preview);

            // Main video
            var video = document.createElement('video');
            video.id = videoId;
            video.className = 'video-js vjs-default-skin vjs-big-play-centered';
            video.controls = true;
            video.preload = 'auto';
            if (paths.poster) video.poster = paths.poster;
            var fallback = document.createElement('p');
            fallback.className = 'vjs-no-js';
            fallback.innerHTML = 'Please enable JavaScript and use a browser that <a href="https://videojs.com/html5-video-support/" target="_blank">supports HTML5 video</a>.';
            video.appendChild(fallback);
            wrapper.appendChild(video);

            // Quality badge
            var badge = document.createElement('div');
            badge.className = 'quality-badge';
            badge.textContent = 'Auto';
            wrapper.appendChild(badge);

            this.appendChild(wrapper);

            // Store refs
            this._wrapper = wrapper;
            this._previewEl = preview;
            this._videoEl = video;
            this._badgeEl = badge;
        };

        // ----------------------------------------------------------------
        // PLAYER INIT
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._initPlayer = function () {
            var self = this;
            var paths = this._getPaths();

            this._player = videojs(this._videoEl.id, {
                fluid: false,
                responsive: true,
                playbackRates: this._getPlaybackRates(),
                html5: {
                    vhs: {
                        overrideNative: !videojs.browser.IS_SAFARI,
                        smoothQualityChange: true,
                        bandwidth: 5000000
                    },
                    nativeAudioTracks: false,
                    nativeVideoTracks: false,
                    nativeTextTracks: false
                }
            });

            // Preview hover
            this._setupPreview();

            // Events
            this._player.on('loadedmetadata', function () { self._onMetadata(); });
            this._player.on('error', function () { self._onError(); });
            this._player.on('playing', function () { self._onPlaying(); });

            // Keyboard
            this._updateKeyboardHandler();

            this._initialized = true;

            // Load initial stream
            this._loadStream();
        };

        // ----------------------------------------------------------------
        // STREAM LOADING
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._loadStream = function () {
            var paths = this._getPaths();

            this._hasFallenBack = false;
            this._dashQualities = [];
            this._hasStartedPlaying = false;
            this._wrapper.classList.remove('playing');

            this._currentFormat = getBestFormat();
            var url = this._currentFormat === 'hls' ? paths.hlsManifest : paths.dashManifest;

            this._badgeEl.textContent = 'Auto';
            if (this._qualityContainer) {
                this._qualityContainer.querySelector('.quality-label').textContent = 'AUTO';
            }

            this._player.src({ src: url, type: MIME[this._currentFormat] });
        };

        HlsDashPlayerElement.prototype._reloadStream = function () {
            if (!this._player) return;

            var paths = this._getPaths();

            // Update poster
            if (paths.poster) {
                this._player.poster(paths.poster);
                this._previewEl.poster = paths.poster;
            }

            // Update preview source
            if (paths.previewVideo) {
                this._previewEl.style.display = '';
                this._previewEl.innerHTML = '';
                var source = document.createElement('source');
                source.src = paths.previewVideo;
                source.type = 'video/mp4';
                this._previewEl.appendChild(source);
                this._previewEl.load();
            } else {
                this._previewEl.style.display = 'none';
            }

            // Reset quality UI
            if (this._qualityContainer) {
                this._qualityContainer.remove();
                this._qualityContainer = null;
                this._qualityMenu = null;
                this._qualityMenuVisible = false;
            }

            this._loadStream();
        };

        // ----------------------------------------------------------------
        // PREVIEW VIDEO
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._setupPreview = function () {
            var self = this;
            var paths = this._getPaths();
            if (!paths.previewVideo) return;

            this._wrapper.addEventListener('mouseenter', function () {
                if (!self._hasStartedPlaying && self._getPaths().previewVideo) {
                    self._previewEl.classList.add('active');
                    self._previewEl.play().catch(function () {});
                }
            });

            this._wrapper.addEventListener('mouseleave', function () {
                if (!self._hasStartedPlaying) {
                    self._previewEl.classList.remove('active');
                    self._previewEl.pause();
                    self._previewEl.currentTime = 0;
                }
            });
        };

        // ----------------------------------------------------------------
        // METADATA — Quality selector + thumbnails + subtitles
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._onMetadata = function () {
            var self = this;
            var paths = this._getPaths();

            this._createQualitySelector();

            // VTT Thumbnails
            if (paths.thumbnailsVtt && this._player.vttThumbnails) {
                this._player.vttThumbnails({
                    src: paths.thumbnailsVtt,
                    showTimestamp: true
                });
            }

            // Subtitle fallback
            setTimeout(function () {
                var tracks = self._player.textTracks();
                var hasSubs = false;
                for (var i = 0; i < tracks.length; i++) {
                    if (tracks[i].kind === 'subtitles' || tracks[i].kind === 'captions') {
                        hasSubs = true;
                        break;
                    }
                }
                if (!hasSubs) self._loadSubtitlesFromManifest();
            }, 800);

            // Quality levels
            if (this._currentFormat === 'dash') {
                setTimeout(function () {
                    if (!self._player.dash || !self._player.dash.mediaPlayer) return;
                    var list = self._player.dash.mediaPlayer.getBitrateInfoListFor('video');
                    if (!list || list.length === 0) return;

                    self._dashQualities = list.map(function (info) {
                        return { index: info.qualityIndex, height: info.height, bitrate: info.bitrate };
                    }).sort(function (a, b) { return b.height - a.height; });

                    self._renderQualityMenu(self._dashQualities);
                }, 500);
            } else {
                this._hlsQualityLevels = this._player.qualityLevels();

                var tryRender = function () {
                    if (!self._hlsQualityLevels || self._hlsQualityLevels.length === 0) return;
                    var levels = [];
                    for (var i = 0; i < self._hlsQualityLevels.length; i++) {
                        levels.push({
                            index: i,
                            height: self._hlsQualityLevels[i].height,
                            bitrate: self._hlsQualityLevels[i].bitrate
                        });
                    }
                    levels.sort(function (a, b) { return b.height - a.height; });
                    self._renderQualityMenu(levels);
                };

                this._hlsQualityLevels.on('addqualitylevel', tryRender);
                tryRender();
            }
        };

        // ----------------------------------------------------------------
        // QUALITY SELECTOR UI
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._createQualitySelector = function () {
            if (this._qualityContainer) return;

            var self = this;

            this._qualityContainer = document.createElement('div');
            this._qualityContainer.className = 'vjs-quality-container vjs-control';

            var btn = document.createElement('button');
            btn.className = 'vjs-quality-btn';
            btn.title = 'Quality';
            btn.innerHTML = '<span class="quality-label">AUTO</span>';

            this._qualityMenu = document.createElement('div');
            this._qualityMenu.className = 'vjs-quality-menu';
            this._qualityMenu.innerHTML = '<div class="quality-option selected" data-index="-1">Auto</div>';

            this._qualityContainer.appendChild(btn);
            this._qualityContainer.appendChild(this._qualityMenu);

            var controlBar = this._player.controlBar.el();
            var fsBtn = controlBar.querySelector('.vjs-fullscreen-control');
            if (fsBtn) {
                controlBar.insertBefore(this._qualityContainer, fsBtn);
            } else {
                controlBar.appendChild(this._qualityContainer);
            }

            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                self._qualityMenuVisible = !self._qualityMenuVisible;
                self._qualityMenu.style.display = self._qualityMenuVisible ? 'block' : 'none';
            });

            // Close menu on outside click
            if (this._docClickHandler) {
                document.removeEventListener('click', this._docClickHandler);
            }
            this._docClickHandler = function (e) {
                if (self._qualityContainer && !self._qualityContainer.contains(e.target)) {
                    self._qualityMenu.style.display = 'none';
                    self._qualityMenuVisible = false;
                }
            };
            document.addEventListener('click', this._docClickHandler);
        };

        HlsDashPlayerElement.prototype._renderQualityMenu = function (levels) {
            if (!this._qualityMenu || levels.length === 0) return;

            var self = this;
            var html = '<div class="quality-option selected" data-index="-1">Auto</div>';
            levels.forEach(function (lvl) {
                html += '<div class="quality-option" data-index="' + lvl.index + '" data-height="' + lvl.height + '">'
                    + lvl.height + 'p</div>';
            });
            this._qualityMenu.innerHTML = html;

            this._qualityMenu.querySelectorAll('.quality-option').forEach(function (item) {
                item.addEventListener('click', function (e) {
                    e.stopPropagation();
                    var idx = parseInt(this.dataset.index);
                    var height = this.dataset.height;

                    self._qualityMenu.querySelectorAll('.quality-option').forEach(function (el) {
                        el.classList.remove('selected');
                    });
                    this.classList.add('selected');

                    if (idx === -1) {
                        self._setQualityAuto();
                        self._badgeEl.textContent = 'Auto';
                        self._qualityContainer.querySelector('.quality-label').textContent = 'AUTO';
                    } else {
                        self._setQualityFixed(idx);
                        self._badgeEl.textContent = height + 'p';
                        self._qualityContainer.querySelector('.quality-label').textContent = height + 'p';
                    }

                    self._qualityMenu.style.display = 'none';
                    self._qualityMenuVisible = false;
                });
            });
        };

        HlsDashPlayerElement.prototype._setQualityFixed = function (index) {
            if (this._currentFormat === 'dash') {
                if (!this._player.dash || !this._player.dash.mediaPlayer) return;
                this._player.dash.mediaPlayer.updateSettings({
                    streaming: { abr: { autoSwitchBitrate: { video: false } } }
                });
                this._player.dash.mediaPlayer.setQualityFor('video', index);
            } else {
                if (!this._hlsQualityLevels) return;
                for (var i = 0; i < this._hlsQualityLevels.length; i++) {
                    this._hlsQualityLevels[i].enabled = (i === index);
                }
            }
        };

        HlsDashPlayerElement.prototype._setQualityAuto = function () {
            if (this._currentFormat === 'dash') {
                if (!this._player.dash || !this._player.dash.mediaPlayer) return;
                this._player.dash.mediaPlayer.updateSettings({
                    streaming: { abr: { autoSwitchBitrate: { video: true } } }
                });
            } else {
                if (!this._hlsQualityLevels) return;
                for (var i = 0; i < this._hlsQualityLevels.length; i++) {
                    this._hlsQualityLevels[i].enabled = true;
                }
            }
        };

        // ----------------------------------------------------------------
        // SUBTITLE FALLBACK
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._loadSubtitlesFromManifest = function () {
            var self = this;
            var paths = this._getPaths();

            fetch(paths.hlsManifest)
                .then(function (r) { return r.text(); })
                .then(function (text) {
                    text.split('\n').forEach(function (line) {
                        line = line.trim();
                        if (!line.startsWith('#EXT-X-MEDIA:TYPE=SUBTITLES')) return;

                        var nameMatch = line.match(/NAME="([^"]+)"/);
                        var langMatch = line.match(/LANGUAGE="([^"]+)"/);
                        var uriMatch  = line.match(/URI="([^"]+)"/);
                        if (!nameMatch || !uriMatch) return;

                        var vttSrc = uriMatch[1].replace('.m3u8', '.vtt');
                        self._player.addRemoteTextTrack({
                            kind: 'subtitles',
                            src: vttSrc,
                            language: langMatch ? langMatch[1] : 'und',
                            label: nameMatch[1],
                            default: false
                        }, false);
                    });
                })
                .catch(function () {});
        };

        // ----------------------------------------------------------------
        // ERROR HANDLING WITH FALLBACK
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._onError = function () {
            var error = this._player.error();
            if (!error) return;

            var paths = this._getPaths();

            if (!this._hasFallenBack && this._currentFormat === 'dash' && (error.code === 3 || error.code === 4)) {
                this._hasFallenBack = true;
                this._currentFormat = 'hls';
                this._player.src({ src: paths.hlsManifest, type: MIME.hls });
                return;
            }
        };

        // ----------------------------------------------------------------
        // PLAYING STATE
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._onPlaying = function () {
            this._hasStartedPlaying = true;
            this._wrapper.classList.add('playing');
            if (this._previewEl) {
                this._previewEl.pause();
                this._previewEl.classList.remove('active');
            }
        };

        // ----------------------------------------------------------------
        // KEYBOARD SHORTCUTS
        // ----------------------------------------------------------------
        HlsDashPlayerElement.prototype._updateKeyboardHandler = function () {
            var self = this;

            // Remove existing handler
            if (this._keydownHandler) {
                document.removeEventListener('keydown', this._keydownHandler);
                this._keydownHandler = null;
            }

            if (this.hasAttribute('no-keyboard')) return;

            this._keydownHandler = function (e) {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
                if (!self._player) return;

                switch (e.key.toLowerCase()) {
                    case ' ': case 'k':
                        e.preventDefault();
                        self._player.paused() ? self._player.play() : self._player.pause();
                        break;
                    case 'f':
                        e.preventDefault();
                        self._player.isFullscreen() ? self._player.exitFullscreen() : self._player.requestFullscreen();
                        break;
                    case 'm':
                        e.preventDefault();
                        self._player.muted(!self._player.muted());
                        break;
                    case 'arrowleft':
                        e.preventDefault();
                        self._player.currentTime(Math.max(0, self._player.currentTime() - 5));
                        break;
                    case 'arrowright':
                        e.preventDefault();
                        self._player.currentTime(Math.min(self._player.duration(), self._player.currentTime() + 5));
                        break;
                    case 'arrowup':
                        e.preventDefault();
                        self._player.volume(Math.min(1, self._player.volume() + 0.1));
                        break;
                    case 'arrowdown':
                        e.preventDefault();
                        self._player.volume(Math.max(0, self._player.volume() - 0.1));
                        break;
                    case 'c':
                        e.preventDefault();
                        var tracks = self._player.textTracks();
                        for (var i = 0; i < tracks.length; i++) {
                            if (tracks[i].kind === 'subtitles') {
                                tracks[i].mode = tracks[i].mode === 'showing' ? 'hidden' : 'showing';
                                break;
                            }
                        }
                        break;
                }
            };
            document.addEventListener('keydown', this._keydownHandler);
        };

        // Register the custom element
        if (!customElements.get('hls-dash-player')) {
            customElements.define('hls-dash-player', HlsDashPlayerElement);
        }

        return HlsDashPlayerElement;
    })();

})();

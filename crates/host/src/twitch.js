;(() => {
  if (window.top !== window) return
  if (window.__markplayTwitch) return
  window.__markplayTwitch = true

  const CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko'
  const GQL = 'https://gql.twitch.tv/gql'

  // --- Built-in Twitch AdBlock (fail-safe: falls back cleanly to original fetch/Worker on any error) ---
  const AD_HOST_RE =
    /(?:^|\.)(?:amazon-adsystem\.com|doubleclick\.net|googlesyndication\.com|imrworldwide\.com|scorecardresearch\.com|ads\.twitch\.tv|spade\.twitch\.tv|countess\.twitch\.tv)$/i

  // 1. Block ad-tracking / display-ad network beacons on the main thread.
  try {
    const origFetch = window.fetch.bind(window)
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : input?.url
        if (typeof url === 'string') {
          const host = new URL(url, location.href).hostname
          if (AD_HOST_RE.test(host)) return Promise.resolve(new Response('', { status: 204 }))
        }
      } catch {
        // Fall through to real fetch.
      }
      return origFetch(input, init)
    }
  } catch {
    // Ignore if fetch is read-only.
  }

  // 2. Hook Twitch's Amazon IVS HLS Blob Worker to swap stitched-ad playlists with clean embed/autoplay streams.
  try {
    const AD_SIGNIFIER = 'stitched'
    const WORKER_HOOK = `
      (function () {
        const realFetch = self.fetch.bind(self);
        const CLIENT_ID = '${CLIENT_ID}';
        const BACKUP_TYPES = ['embed', 'autoplay', 'popout'];
        const backupByChannel = new Map();
        const urlToChannel = new Map();

        function parseVariants(m3u8) {
          const lines = m3u8.split('\\n');
          const out = [];
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith('#EXT-X-STREAM-INF:')) {
              const res = lines[i].match(/RESOLUTION=(\\d+)x(\\d+)/);
              const next = (lines[i + 1] || '').trim();
              if (next && !next.startsWith('#')) {
                out.push({ h: res ? Number(res[2]) : 0, url: next });
              }
            }
          }
          out.sort((a, b) => b.h - a.h);
          return out;
        }

        async function getBackupPlaylist(channel) {
          const cached = backupByChannel.get(channel);
          if (cached && Date.now() - cached.at < 25000 && cached.url) {
            try {
              const r = await realFetch(cached.url);
              if (r.ok) {
                const text = await r.text();
                if (!text.includes('${AD_SIGNIFIER}')) return text;
              }
            } catch {}
          }
          for (const playerType of BACKUP_TYPES) {
            try {
              const gqlRes = await realFetch('https://gql.twitch.tv/gql', {
                method: 'POST',
                headers: { 'Client-Id': CLIENT_ID, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  operationName: 'PlaybackAccessToken',
                  variables: { isLive: true, login: channel, isVod: false, vodID: '', playerType },
                  extensions: {
                    persistedQuery: {
                      version: 1,
                      sha256Hash: '0828119ded1c13477966434e15800ff57ddacf13ba1911c129dc2200705b0712',
                    },
                  },
                }),
              });
              if (!gqlRes.ok) continue;
              const token = (await gqlRes.json())?.data?.streamPlaybackAccessToken;
              if (!token?.value || !token?.signature) continue;
              const qs = new URLSearchParams({
                allow_source: 'true',
                allow_audio_only: 'true',
                fast_bread: 'true',
                p: String(Math.floor(Math.random() * 999999)),
                player_backend: 'mediaplayer',
                playlist_include_framerate: 'true',
                reassignments_supported: 'true',
                sig: token.signature,
                token: token.value,
              });
              const master = await realFetch('https://usher.ttvnw.net/api/channel/hls/' + encodeURIComponent(channel) + '.m3u8?' + qs);
              if (!master.ok) continue;
              const variants = parseVariants(await master.text());
              for (const variant of variants) {
                const sub = await realFetch(variant.url);
                if (!sub.ok) continue;
                const text = await sub.text();
                if (!text.includes('${AD_SIGNIFIER}')) {
                  backupByChannel.set(channel, { url: variant.url, at: Date.now() });
                  return text;
                }
              }
            } catch {}
          }
          return null;
        }

        self.fetch = async function (input, init) {
          const url = typeof input === 'string' ? input : (input && input.url) || '';
          try {
            if (url.includes('usher.ttvnw.net/api/channel/hls/')) {
              const m = url.match(/\\/api\\/channel\\/hls\\/([^.?/]+)\\.m3u8/i);
              const ch = m ? decodeURIComponent(m[1]).toLowerCase() : null;
              const res = await realFetch(input, init);
              if (ch && res.ok) {
                const text = await res.clone().text();
                for (const v of parseVariants(text)) urlToChannel.set(v.url, ch);
              }
              return res;
            }
            if (url.includes('.hls.ttvnw.net/') && url.includes('.m3u8')) {
              const res = await realFetch(input, init);
              if (!res.ok) return res;
              const text = await res.clone().text();
              if (text.includes('${AD_SIGNIFIER}')) {
                const ch = urlToChannel.get(url);
                if (ch) {
                  const clean = await getBackupPlaylist(ch);
                  if (clean) return new Response(clean, { status: 200, headers: { 'Content-Type': 'application/vnd.apple.mpegurl' } });
                }
              }
              return res;
            }
          } catch {}
          return realFetch(input, init);
        };
      })();
    `
    const OriginalWorker = window.Worker
    if (typeof OriginalWorker === 'function') {
      const WrappedWorker = function (scriptURL, options) {
        try {
          const urlStr = String(scriptURL)
          if (urlStr.startsWith('blob:')) {
            const patched = `${WORKER_HOOK}\nimportScripts(${JSON.stringify(urlStr)});`
            const blobUrl = URL.createObjectURL(new Blob([patched], { type: 'application/javascript' }))
            return new OriginalWorker(blobUrl, options)
          }
        } catch {
          // Fall back cleanly to original worker.
        }
        return new OriginalWorker(scriptURL, options)
      }
      WrappedWorker.prototype = OriginalWorker.prototype
      window.Worker = WrappedWorker
    }
  } catch {
    // Ignore if Worker cannot be wrapped.
  }
  const NON_CHANNEL = new Set([
    '',
    'directory',
    'downloads',
    'jobs',
    'login',
    'p',
    'payments',
    'search',
    'settings',
    'signup',
    'subscriptions',
    'turbo',
    'videos',
    'wallet',
  ])

  const send = (payload) => {
    try {
      window.chrome?.webview?.postMessage(payload)
    } catch {
      // Host unavailable.
    }
  }

  const pageChannel = () => {
    const seg = location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || ''
    if (!seg || NON_CHANNEL.has(seg.toLowerCase())) return null
    return /^[a-zA-Z0-9_]{2,32}$/.test(seg) ? seg.toLowerCase() : null
  }

  const readAuthToken = () => {
    const match = document.cookie.match(/(?:^|;\s*)auth-token=([^;]+)/)
    return match ? decodeURIComponent(match[1]) : null
  }

  async function gql(query, variables) {
    const token = readAuthToken()
    const headers = {
      'Client-Id': CLIENT_ID,
      'Content-Type': 'application/json',
    }
    if (token) headers.Authorization = `OAuth ${token}`
    const response = await fetch(GQL, {
      method: 'POST',
      headers,
      body: JSON.stringify(variables ? { query, variables } : { query }),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json = await response.json()
    return json?.data ?? null
  }

  const mapNode = (user, stream) => {
    if (!user || !user.login) return null
    const live = Boolean(stream && stream.id)
    return {
      login: String(user.login),
      name: String(user.displayName || user.login),
      title: String(stream?.title || ''),
      game: String(stream?.game?.name || ''),
      viewers: Number(stream?.viewersCount || 0) || 0,
      thumbnail: stream?.previewImageURL ? String(stream.previewImageURL) : null,
      avatar: user.profileImageURL ? String(user.profileImageURL) : null,
      live,
    }
  }

  async function checkAccount() {
    const token = readAuthToken()
    if (!token) {
      send({ account: { signedIn: false, name: null, avatar: null } })
      return
    }
    try {
      const data = await gql('query { currentUser { login displayName profileImageURL(width: 70) } }')
      const user = data?.currentUser
      if (user && user.login) {
        send({
          account: {
            signedIn: true,
            name: String(user.displayName || user.login),
            avatar: user.profileImageURL ? String(user.profileImageURL) : null,
          },
        })
      } else {
        send({ account: { signedIn: false, name: null, avatar: null } })
      }
    } catch {
      // Fallback: cookie exists, report signed in even if GQL temporarily failed.
      send({ account: { signedIn: true, name: null, avatar: null } })
    }
  }

  async function fetchFeed(id, which, language) {
    try {
      if (which === 'following') {
        const token = readAuthToken()
        if (!token) {
          send({ answer: { id, streams: [], failed: false } })
          return
        }
        const data = await gql(
          `query {
            currentUser {
              followedLiveUsers(first: 30) {
                edges {
                  node {
                    login
                    displayName
                    profileImageURL(width: 70)
                    stream {
                      id
                      title
                      viewersCount
                      previewImageURL(width: 640, height: 360)
                      game { name }
                    }
                  }
                }
              }
            }
          }`,
        )
        const edges = data?.currentUser?.followedLiveUsers?.edges ?? []
        const streams = edges.map((edge) => mapNode(edge?.node, edge?.node?.stream)).filter(Boolean)
        send({ answer: { id, streams, failed: false } })
        return
      }
      const lang = typeof language === 'string' && /^(ZH|EN|JA|KO)$/.test(language) ? language : null
      const options = lang
        ? `{ sort: VIEWER_COUNT, languages: [${lang}] }`
        : `{ sort: VIEWER_COUNT, recommendationsContext: { platform: "web" } }`
      const data = await gql(
        `query {
          streams(first: 24, options: ${options}) {
            edges {
              node {
                id
                title
                viewersCount
                previewImageURL(width: 640, height: 360)
                game { name }
                broadcaster {
                  login
                  displayName
                  profileImageURL(width: 70)
                }
              }
            }
          }
        }`,
      )
      const edges = data?.streams?.edges ?? []
      const streams = edges.map((edge) => mapNode(edge?.node?.broadcaster, edge?.node)).filter(Boolean)
      send({ answer: { id, streams, failed: false } })
    } catch {
      send({ answer: { id, streams: [], failed: true } })
    }
  }

  async function fetchSearch(id, query) {
    const trimmed = String(query || '').trim()
    if (!trimmed) {
      send({ answer: { id, streams: [], failed: false } })
      return
    }
    try {
      // Run both searchUsers (handles Chinese/CJK display names cleanly) and searchFor (matches stream titles/games).
      const [usersRes, searchRes] = await Promise.allSettled([
        gql(
          `query($q: String!) {
            searchUsers(userQuery: $q, first: 20) {
              edges {
                node {
                  login
                  displayName
                  profileImageURL(width: 70)
                  stream {
                    id
                    title
                    viewersCount
                    previewImageURL(width: 640, height: 360)
                    game { name }
                  }
                }
              }
            }
          }`,
          { q: trimmed },
        ),
        gql(
          `query($q: String!) {
            searchFor(userQuery: $q, platform: "web") {
              channels {
                items {
                  login
                  displayName
                  profileImageURL(width: 70)
                  stream {
                    id
                    title
                    viewersCount
                    previewImageURL(width: 640, height: 360)
                    game { name }
                  }
                }
              }
            }
          }`,
          { q: trimmed },
        ),
      ])

      const byLogin = new Map()
      const addMapped = (mapped) => {
        if (!mapped || !mapped.login) return
        const key = mapped.login.toLowerCase()
        const existing = byLogin.get(key)
        if (!existing || (mapped.live && !existing.live)) {
          byLogin.set(key, mapped)
        }
      }

      if (usersRes.status === 'fulfilled') {
        const edges = usersRes.value?.searchUsers?.edges ?? []
        for (const edge of edges) addMapped(mapNode(edge?.node, edge?.node?.stream))
      }
      if (searchRes.status === 'fulfilled') {
        const items = searchRes.value?.searchFor?.channels?.items ?? []
        for (const item of items) addMapped(mapNode(item, item?.stream))
      }

      if (byLogin.size === 0 && /^[a-zA-Z0-9_]{2,32}$/.test(trimmed)) {
        const direct = await gql(
          `query($login: String!) {
            user(login: $login) {
              login
              displayName
              profileImageURL(width: 70)
              stream {
                id
                title
                viewersCount
                previewImageURL(width: 640, height: 360)
                game { name }
              }
            }
          }`,
          { login: trimmed.toLowerCase() },
        )
        addMapped(mapNode(direct?.user, direct?.user?.stream))
      }

      const streams = [...byLogin.values()]
      // Show live streams first, sorted by viewers.
      streams.sort((a, b) => Number(b.live) - Number(a.live) || b.viewers - a.viewers)
      send({ answer: { id, streams, failed: false } })
    } catch {
      send({ answer: { id, streams: [], failed: true } })
    }
  }

  // Clean fullscreen video isolation on channel pages.
  const STYLE_ID = 'markplay-twitch-style'
  function ensurePlayerCss() {
    if (!pageChannel() || document.getElementById(STYLE_ID)) return
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = `
      html, body {
        background: #000 !important;
        overflow: hidden !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      video {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: none !important;
        max-height: none !important;
        object-fit: contain !important;
        background: #000 !important;
        z-index: 2147483647 !important;
      }
      .top-nav, .side-nav, .right-column, .channel-info-content,
      .stream-display-ad__container, .video-player__overlay,
      [data-a-target="video-ad-label"],
      [data-test-selector="ad-banner-default-text"],
      [data-a-target="player-overlay-click-handler"],
      [data-a-target="consent-banner"] {
        visibility: hidden !important;
        pointer-events: none !important;
      }
    `
    ;(document.head || document.documentElement).appendChild(style)
  }

  const activeVideo = () => {
    const videos = [...document.querySelectorAll('video')]
    if (videos.length === 0) return null
    return videos.find((v) => v.readyState >= 2 && v.videoWidth > 0) || videos[0]
  }

  const cab =
    typeof window.westplayCabSound === 'function' ? window.westplayCabSound(() => activeVideo(), send) : null
  let userPaused = false
  let wantedVolume = 1
  let lastReported = ''

  function dismissGates() {
    if (!pageChannel()) return
    const selectors = [
      '[data-a-target="player-overlay-mature-accept"]',
      '[data-a-target="content-classification-gate-overlay-start-watching-button"]',
      '[data-a-target="consent-banner-accept"]',
      'button[data-a-target="player-overlay-content-gate-button"]',
    ]
    for (const selector of selectors) {
      const btn = document.querySelector(selector)
      if (btn instanceof HTMLElement) btn.click()
    }
  }

  function tickPlayer() {
    const channel = pageChannel()
    const video = activeVideo()
    if (!channel) {
      // Idle page (/directory): never let any background preview play audio or video.
      for (const el of document.querySelectorAll('video')) {
        if (!el.paused) el.pause()
        el.muted = true
      }
      const next = JSON.stringify({ channel: null, playing: false, buffering: false, volume: wantedVolume, muted: false })
      if (next !== lastReported) {
        lastReported = next
        send({ state: JSON.parse(next) })
      }
      return
    }
    ensurePlayerCss()
    dismissGates()
    const adShowing = Boolean(
      document.querySelector('[data-a-target="video-ad-label"], [data-a-target="video-ad-countdown"]'),
    )
    if (video) {
      if (Math.abs(video.volume - wantedVolume) > 0.01) video.volume = wantedVolume
      if (adShowing) {
        if (!video.muted) video.muted = true
      } else if (!userPaused) {
        if (video.muted) video.muted = false
        if (video.paused && video.readyState >= 2) {
          video.play().catch(() => {})
        }
      }
      cab?.tick()
    }
    const playing = Boolean(video && !video.paused && !video.ended && video.readyState >= 3)
    const buffering = Boolean(!video || (!userPaused && video.readyState < 3))
    const payload = {
      channel,
      playing,
      buffering,
      volume: wantedVolume,
      muted: Boolean(video?.muted),
    }
    const serialized = JSON.stringify(payload)
    if (serialized !== lastReported) {
      lastReported = serialized
      send({ state: payload })
    }
  }

  function handleCommand(cmd) {
    if (!cmd || typeof cmd !== 'object') return
    switch (cmd.action) {
      case 'load': {
        const channel = String(cmd.channel || '').trim().toLowerCase()
        if (!/^[a-z0-9_]{2,32}$/.test(channel)) return
        userPaused = false
        if (pageChannel() === channel) {
          const video = activeVideo()
          if (video) {
            video.muted = false
            video.play().catch(() => {})
          }
        } else {
          location.assign(`https://www.twitch.tv/${encodeURIComponent(channel)}`)
        }
        return
      }
      case 'stop': {
        userPaused = true
        for (const el of document.querySelectorAll('video')) {
          el.pause()
          el.muted = true
        }
        if (pageChannel()) location.assign('https://www.twitch.tv/directory')
        return
      }
      case 'play': {
        userPaused = false
        const video = activeVideo()
        if (video) {
          video.muted = false
          video.play().catch(() => {})
        }
        return
      }
      case 'pause': {
        userPaused = true
        const video = activeVideo()
        if (video) video.pause()
        return
      }
      case 'volume': {
        const pct = Number(cmd.percent)
        if (Number.isFinite(pct)) {
          wantedVolume = Math.max(0, Math.min(1, pct / 100))
          const video = activeVideo()
          if (video) {
            video.volume = wantedVolume
            if (wantedVolume > 0 && !userPaused) video.muted = false
          }
        }
        return
      }
      case 'quality': {
        const q = String(cmd.quality || 'auto')
        let changed = false
        try {
          const prev = localStorage.getItem('video-quality')
          const next = q === 'auto' ? null : JSON.stringify({ default: q })
          if (prev !== next) {
            changed = true
            if (next === null) localStorage.removeItem('video-quality')
            else localStorage.setItem('video-quality', next)
          }
        } catch {
          // Storage blocked.
        }
        if (changed && pageChannel()) location.reload()
        return
      }
      case 'feed':
        void fetchFeed(cmd.id, cmd.which, cmd.language)
        return
      case 'search':
        void fetchSearch(cmd.id, cmd.query)
        return
      case 'speakers':
        cab?.speakers(cmd.speakers)
        return
      case 'head':
        cab?.head(cmd)
        return
      case 'outside':
        cab?.outside(Boolean(cmd.on), Number(cmd.distance) || 0)
        return
      case 'equalizer':
        cab?.equalizer(cmd)
        return
      case 'spectrum':
        cab?.spectrum(Boolean(cmd.on))
        return
    }
  }

  window.chrome?.webview?.addEventListener('message', (event) => handleCommand(event.data))

  const boot = () => {
    ensurePlayerCss()
    send({ ready: true })
    void checkAccount()
    setInterval(tickPlayer, 250)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  } else {
    boot()
  }
})()

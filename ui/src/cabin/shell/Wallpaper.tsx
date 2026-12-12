import { useEffect, useRef, useState } from 'react'
import { useWallpapers } from '../state/looks'
import { useCabin, useLive } from '../state/store'
import { allWallpaperSources, isAnimatedImageWallpaper, isVideoWallpaper, prepareWallpaper } from '../wallpapers'

/** Must match --motion-duration in shell.css: how long the outgoing wallpaper stays under the incoming one. */
const TRANSITION_MS = 650

interface Layer {
  src: string
  key: number
}

/**
 * The wallpaper behind everything. Supports static images (pre-scaled bitmaps), animated GIF/WebP,
 * and hardware-decoded MP4/WebM looping video wallpapers (which automatically pause when the game is
 * paused, hidden, or covered by a full-screen opaque app to save GPU power).
 */
export function Wallpaper({ src }: { src: string }) {
  const [layers, setLayers] = useState<Layer[]>([{ src, key: 0 }])
  const prepared = usePreparedWallpapers()
  const gamePaused = useLive((s) => (s.telemetry?.paused ?? false) || !s.gameShown)
  const route = useCabin((s) => s.navigation.route)
  const occluded =
    route.kind === 'app' &&
    (route.app === 'maps' || route.app === 'youtube' || route.app === 'twitch' || route.app === 'safari')
  const pauseVideo = gamePaused || occluded

  // A new image starts a crossfade. Adjusting state while rendering (instead of in an effect) is React's
  // pattern for state that follows a prop: the new layer is there in the very first render with it.
  const top = layers[layers.length - 1]
  if (top.src !== src) {
    setLayers([top, { src, key: top.key + 1 }])
  }

  useEffect(() => {
    if (layers.length < 2) return
    const timer = setTimeout(() => setLayers((current) => current.slice(-1)), TRANSITION_MS)
    return () => clearTimeout(timer)
  }, [layers])

  return (
    <div className="wallpaper-stack">
      {layers.map((layer) =>
        isVideoWallpaper(layer.src) ? (
          <WallpaperVideo key={layer.key} src={layer.src} paused={pauseVideo} />
        ) : (
          <img key={layer.key} className="wallpaper" src={prepared[layer.src] ?? layer.src} alt="" />
        ),
      )}
    </div>
  )
}

function WallpaperVideo({ src, paused }: { src: string; paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (paused) {
      video.pause()
    } else {
      void video.play().catch(() => {})
    }
  }, [paused, src])
  return (
    <video
      ref={ref}
      className="wallpaper"
      src={src}
      autoPlay={!paused}
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
    />
  )
}

/** Screen-sized bitmaps of every static wallpaper image, by source; skips videos and animated GIF/WebP. */
function usePreparedWallpapers(): Record<string, string> {
  const wallpapers = useWallpapers()
  const [prepared, setPrepared] = useState<Record<string, string>>({})
  const started = useRef(new Set<string>())
  const urls = useRef<string[]>([])
  const alive = useRef(true)
  const sources = allWallpaperSources(wallpapers)
  const key = sources.join('\n')

  useEffect(() => {
    for (const source of sources) {
      if (started.current.has(source)) continue
      started.current.add(source)
      if (isVideoWallpaper(source) || isAnimatedImageWallpaper(source)) continue
      prepareWallpaper(source, window.innerWidth, window.innerHeight)
        .then((url) => {
          if (url.startsWith('blob:')) urls.current.push(url)
          if (alive.current) setPrepared((current) => ({ ...current, [source]: url }))
        })
        .catch((error: unknown) => console.warn(`cannot prepare wallpaper ${source}`, error))
    }
    // Keyed by the sources themselves: each is prepared once, whatever came before it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    alive.current = true
    const made = urls.current
    return () => {
      alive.current = false
      made.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])
  return prepared
}

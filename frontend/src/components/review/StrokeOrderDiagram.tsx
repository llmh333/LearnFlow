import { Flex, Spin } from 'antd'
import { useEffect, useState } from 'react'
import { IconRotate } from '@/assets'

// Bundled locally by scripts/vendor-stroke-order-svgs.mjs for the current content. Any
// character not found there (e.g. a word the user added later) falls back to fetching live from
// AnimCJK's jsdelivr-hosted CDN mirror — same source, just not pre-vendored.
const CDN_BASE = 'https://cdn.jsdelivr.net/gh/parsimonhi/animCJK@master'
const REMOTE_DIRS_BY_LANGUAGE: Record<string, string[]> = {
  zh: ['svgsZhHans'],
  ja: ['svgsJa', 'svgsJaKana'],
}

/**
 * The body only if it really is an SVG. A missing local file is not always a 404: the dev server
 * and the SPA host answer unknown paths with index.html (200), which must not be rendered.
 */
async function svgOrNull(response: Response): Promise<string | null> {
  if (!response.ok) return null
  const text = await response.text()
  return /<svg[\s>]/i.test(text) && !/<html[\s>]/i.test(text) ? text : null
}

async function loadSvg(character: string, languageCode: string): Promise<string | null> {
  const codepoint = character.codePointAt(0)
  if (codepoint === undefined) return null

  // Kanji have their own folder: a shared code point can be drawn differently in Chinese.
  const folder = languageCode === 'ja' && codepoint >= 0x3400 ? 'ja/' : ''
  const local = await svgOrNull(await fetch(`/stroke-order/${folder}${codepoint}.svg`))
  if (local) return local

  for (const dir of REMOTE_DIRS_BY_LANGUAGE[languageCode] ?? []) {
    const remote = await svgOrNull(await fetch(`${CDN_BASE}/${dir}/${codepoint}.svg`))
    if (remote) return remote
  }
  return null
}

/** Animated stroke-order diagram for a single Han/kana character (see WordStrokeOrder for
 * multi-character words). The SVG's own embedded CSS animation runs once on mount; "replay"
 * remounts the node (via `key`) to restart it, since a plain CSS animation can't be rewound. */
export function StrokeOrderDiagram({
  character,
  languageCode,
}: {
  character: string
  languageCode: string
}) {
  const [svg, setSvg] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [playCount, setPlayCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    setSvg(null)
    setFailed(false)
    loadSvg(character, languageCode).then((result) => {
      if (cancelled) return
      if (result) setSvg(result)
      else setFailed(true)
    })
    return () => {
      cancelled = true
    }
  }, [character, languageCode])

  if (failed) {
    return (
      <Flex
        align="center"
        justify="center"
        className="h-32 w-32 rounded-xl border border-dashed border-slate-300 text-3xl text-slate-400 dark:border-slate-700"
      >
        {character}
      </Flex>
    )
  }

  return (
    <Flex vertical align="center" gap={4}>
      {/* Always a white "paper" background, even in dark mode: the animated stroke is drawn in a
          fixed dark color (see index.css), which would be invisible on a dark card. */}
      <Flex
        align="center"
        justify="center"
        className="stroke-order-canvas h-32 w-32 rounded-xl border border-slate-200 bg-white"
      >
        {svg ? (
          <div
            key={playCount}
            className="h-28 w-28 [&_svg]:h-full [&_svg]:w-full"
            // Source is always a fixed bundled asset or the AnimCJK CDN — never user input.
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <Spin size="small" />
        )}
      </Flex>
      {svg && (
        <button
          type="button"
          onClick={() => setPlayCount((count) => count + 1)}
          className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <IconRotate size={11} />
          <span>Xem lại</span>
        </button>
      )}
    </Flex>
  )
}

export type Preset = {
  slug: string
  name: string
  /** Artwork in /public/art. */
  image: string
  /** Added to the prompt when the generation runs. Empty for no preset. */
  instruction: string
}

function preset(
  folder: string,
  slug: string,
  name: string,
  instruction: string
): Preset {
  return { slug, name, image: `/art/${folder}/${slug}.webp`, instruction }
}

/** Camera moves and looks for video. The first one adds nothing. */
export const videoPresets: Preset[] = [
  preset("presets", "general", "General", ""),
  preset(
    "presets",
    "dolly-zoom",
    "Dolly Zoom",
    "Camera: dolly zoom (vertigo effect). The camera pushes in on the subject while zooming out, so the subject stays the same size and the background stretches away."
  ),
  preset(
    "presets",
    "neon-city",
    "Neon City",
    "Look: night-time city drenched in magenta and cyan neon, wet reflective streets, light haze, cinematic contrast."
  ),
  preset(
    "presets",
    "crash-zoom",
    "Crash Zoom",
    "Camera: crash zoom. A sudden, very fast zoom in on the subject with motion blur, then a hold."
  ),
  preset(
    "presets",
    "fpv-drone",
    "FPV Drone",
    "Camera: FPV drone. Fast, agile first-person flight that dives and weaves through the scene with banking turns."
  ),
  preset(
    "presets",
    "in-the-dark",
    "In the Dark",
    "Look: near-total darkness lit by a single hard light source, deep shadows, visible beam in fog, high tension."
  ),
  preset(
    "presets",
    "bullet-time",
    "Bullet Time",
    "Camera: bullet time. The action freezes or runs in extreme slow motion while the camera sweeps around the subject."
  ),
  preset(
    "presets",
    "360-orbit",
    "360 Orbit",
    "Camera: 360 orbit. The camera travels in a full smooth circle around the subject, keeping it centred."
  ),
  preset(
    "presets",
    "cgi-breakdown",
    "CGI Breakdown",
    "Look: VFX breakdown. The shot wipes between grey clay render, wireframe and the final photoreal image."
  ),
  preset(
    "presets",
    "handheld",
    "Handheld",
    "Camera: handheld. Organic documentary-style shake and small reframes, as if carried by an operator."
  ),
  preset(
    "presets",
    "whip-pan",
    "Whip Pan",
    "Camera: whip pan. A very fast horizontal pan with heavy motion blur that lands on the subject."
  ),
  preset(
    "presets",
    "low-angle",
    "Low Angle",
    "Camera: low angle. Shot from near the ground looking up, making the subject tower over the frame."
  ),
  preset(
    "presets",
    "timelapse",
    "Timelapse",
    "Camera: timelapse. Locked-off frame where time passes quickly: clouds race, light shifts, crowds and traffic streak."
  ),
  preset(
    "presets",
    "macro",
    "Macro",
    "Camera: macro. Extreme close-up with very shallow depth of field and a slow, gentle push in."
  ),
  preset(
    "presets",
    "tracking",
    "Tracking",
    "Camera: tracking shot. The camera moves alongside the subject at the same speed, keeping it sharp while the background streaks past."
  ),
]

/** Looks for images. The first one adds nothing. */
export const imageStyles: Preset[] = [
  preset("styles", "general", "General", ""),
  preset(
    "styles",
    "cinematic",
    "Cinematic",
    "Style: cinematic film still, anamorphic lens, teal and orange grade, shallow depth of field, subtle lens flare."
  ),
  preset(
    "styles",
    "editorial",
    "Editorial",
    "Style: high-fashion magazine editorial, hard direct flash, bold coloured backdrop, confident composition."
  ),
  preset(
    "styles",
    "product",
    "Product",
    "Style: studio product photography, controlled softbox lighting, clean reflective surface, crisp detail."
  ),
  preset(
    "styles",
    "anime",
    "Anime",
    "Style: hand-painted anime key art, clean line work, painterly backgrounds, soft cel shading."
  ),
  preset(
    "styles",
    "3d-render",
    "3D Render",
    "Style: stylised 3D render, soft clay-like materials, global illumination, rounded friendly shapes."
  ),
  preset(
    "styles",
    "film",
    "35mm Film",
    "Style: 35mm analog film photograph, visible grain, slightly faded colours, natural light, a faint light leak."
  ),
  preset(
    "styles",
    "watercolor",
    "Watercolor",
    "Style: loose watercolor illustration on textured paper, soft bleeding washes, visible brush strokes."
  ),
]

const trendingSlugs = [
  "dolly-zoom",
  "neon-city",
  "fpv-drone",
  "bullet-time",
  "360-orbit",
  "handheld",
]

export const trendingPresets = trendingSlugs.map(
  (slug) => videoPresets.find((item) => item.slug === slug)!
)

export function getVideoPreset(slug: string) {
  return videoPresets.find((item) => item.slug === slug)
}

export function getImageStyle(slug: string) {
  return imageStyles.find((item) => item.slug === slug)
}

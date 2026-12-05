import type { Metadata } from "next"
import Image from "next/image"

import {
  HowItWorks,
  PanelHeader,
  PanelTabs,
  Step,
} from "@/components/studio/panel"

export const metadata: Metadata = { title: "Create audio" }

const modes = [
  {
    title: "Speech",
    description: "Turn a script into narration with a choice of voices",
    image: "/art/steps/audio-speech.webp",
  },
  {
    title: "Music",
    description: "Describe a track and get up to two minutes, with or without vocals",
    image: "/art/steps/audio-music.webp",
  },
  {
    title: "Sound effects",
    description: "Describe a sound and get a clip, optionally as a seamless loop",
    image: "/art/steps/audio-sfx.webp",
  },
]

export default function CreateAudioPage() {
  return (
    <>
      <PanelHeader>
        <PanelTabs kind="audio" />
      </PanelHeader>
      <HowItWorks
        title="Make audio from text"
        description="Pick a tab on the left for speech, music or sound effects, write what you want to hear, and generate. Everything lands in History as an MP3."
      >
        {modes.map((mode) => (
          <Step key={mode.title} title={mode.title} description={mode.description}>
            <div
              aria-hidden="true"
              className="relative h-59 overflow-clip rounded-[16px] bg-card"
            >
              <Image
                src={mode.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 30vw, 90vw"
                className="object-cover"
              />
            </div>
          </Step>
        ))}
      </HowItWorks>
    </>
  )
}

import type { Metadata } from "next"
import Image from "next/image"
import { PlayIcon } from "lucide-react"

import {
  HowItWorks,
  PanelHeader,
  PanelTabs,
  Step,
} from "@/components/studio/panel"
import { videoPresets } from "@/lib/presets"

export const metadata: Metadata = { title: "Create video" }

const stepPresets = ["handheld", "fpv-drone", "low-angle"].map(
  (slug) => videoPresets.find((preset) => preset.slug === slug)!
)

export default function CreateVideoPage() {
  return (
    <>
      <PanelHeader>
        <PanelTabs kind="video" />
      </PanelHeader>
      <HowItWorks
        title="Make videos from a prompt"
        description={`Describe a shot, optionally pin a start and end frame, and pick one of ${videoPresets.length} camera presets, or stay on General for full manual control.`}
      >
        <Step
          title="Add a frame"
          description="Optionally upload a JPEG or PNG as the first frame, and another as the last"
        >
          <div
            aria-hidden="true"
            className="relative flex h-59 items-center justify-center overflow-clip rounded-[16px] bg-card"
          >
            <div className="relative h-40 w-52 -rotate-4 overflow-clip rounded-lg border-2 border-primary">
              <Image
                src="/art/steps/video-start.webp"
                alt=""
                fill
                sizes="208px"
                className="object-cover"
              />
            </div>
          </div>
        </Step>

        <Step
          title="Choose a preset"
          description="Pick the camera move or look that is added to your prompt"
        >
          <div
            aria-hidden="true"
            className="flex h-59 items-center justify-center gap-2.5 overflow-clip rounded-[16px] bg-card"
          >
            {stepPresets.map((preset, index) => (
              <div
                key={preset.slug}
                className={
                  index === 1
                    ? "relative h-46 w-33 shrink-0 overflow-clip rounded-[12px] border-2 border-primary"
                    : "relative h-37.5 w-24 shrink-0 overflow-clip rounded-lg opacity-60"
                }
              >
                <Image
                  src={preset.image}
                  alt=""
                  fill
                  sizes="132px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </Step>

        <Step
          title="Get your video"
          description="Generate, then follow it live in History while you keep creating"
        >
          <div
            aria-hidden="true"
            className="flex h-59 items-center justify-center overflow-clip rounded-[16px] bg-black"
          >
            <div className="relative flex h-4/5 w-[86%] items-center justify-center overflow-clip rounded-xl border-3 border-foreground">
              <Image
                src="/art/steps/video-result.webp"
                alt=""
                fill
                sizes="400px"
                className="object-cover"
              />
              <span className="relative flex size-11 items-center justify-center rounded-full bg-background/55">
                <PlayIcon className="size-4 fill-current" />
              </span>
            </div>
          </div>
        </Step>
      </HowItWorks>
    </>
  )
}

import type { Metadata } from "next"
import Image from "next/image"

import {
  HowItWorks,
  PanelHeader,
  PanelTabs,
  Step,
} from "@/components/studio/panel"
import { IMAGE_MODELS } from "@/lib/models"
import { imageStyles } from "@/lib/presets"

export const metadata: Metadata = { title: "Create image" }

const stepStyles = ["film", "cinematic", "anime"].map(
  (slug) => imageStyles.find((style) => style.slug === slug)!
)

export default function CreateImagePage() {
  return (
    <>
      <PanelHeader>
        <PanelTabs kind="image" />
      </PanelHeader>
      <HowItWorks
        title="Make images from a prompt"
        description={`Describe a picture, choose from ${IMAGE_MODELS.length} models and ${imageStyles.length} styles, and generate up to four at once. Any result can become the start frame of a video.`}
      >
        <Step
          title="Describe it"
          description="Write a prompt; Enhance expands it into a detailed brief for the model"
        >
          <div
            aria-hidden="true"
            className="flex h-59 flex-col justify-center gap-3 overflow-clip rounded-[16px] bg-card px-7"
          >
            <p className="text-xs/4 text-muted-foreground">Prompt</p>
            <p className="font-heading text-xl/7 font-bold">
              A greenhouse on a cliff above the clouds at golden hour
              <span className="ml-0.5 inline-block h-5 w-0.5 translate-y-0.5 bg-primary" />
            </p>
          </div>
        </Step>

        <Step
          title="Choose a style"
          description="Pick the look that is added to your prompt, or stay on General"
        >
          <div
            aria-hidden="true"
            className="flex h-59 items-center justify-center gap-2.5 overflow-clip rounded-[16px] bg-card"
          >
            {stepStyles.map((style, index) => (
              <div
                key={style.slug}
                className={
                  index === 1
                    ? "relative h-46 w-33 shrink-0 overflow-clip rounded-[12px] border-2 border-primary"
                    : "relative h-37.5 w-24 shrink-0 overflow-clip rounded-lg opacity-60"
                }
              >
                <Image
                  src={style.image}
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
          title="Get your images"
          description="Download them, reuse one as a reference, or animate it into a video"
        >
          <div
            aria-hidden="true"
            className="flex h-59 items-center justify-center overflow-clip rounded-[16px] bg-black"
          >
            <div className="relative h-4/5 aspect-square overflow-clip rounded-xl border-3 border-foreground">
              <Image
                src="/art/steps/image-result.webp"
                alt=""
                fill
                sizes="200px"
                className="object-cover"
              />
            </div>
          </div>
        </Step>
      </HowItWorks>
    </>
  )
}

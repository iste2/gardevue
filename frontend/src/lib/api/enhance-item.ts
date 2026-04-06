import { mastraClient } from "@/lib/mastra"

export interface EnhanceItemResult {
  description: string
  imageFile: File
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Remove data URL prefix (e.g. "data:image/jpeg;base64,")
      const base64 = result.split(",")[1]
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function base64ToFile(
  base64: string,
  mimeType: string,
  filename: string
): File {
  const byteString = atob(base64)
  const bytes = new Uint8Array(byteString.length)
  for (let i = 0; i < byteString.length; i++) {
    bytes[i] = byteString.charCodeAt(i)
  }
  return new File([bytes], filename, { type: mimeType })
}

export async function enhanceItem(
  image: File,
  description: string
): Promise<EnhanceItemResult> {
  const imageBase64 = await fileToBase64(image)

  const workflow = mastraClient.getWorkflow("enhanceItemWorkflow")
  const run = await workflow.createRun()
  const result = await run.startAsync({
    inputData: {
      imageBase64,
      mimeType: image.type,
      description,
    },
  })

  if (result.status !== "success") {
    throw new Error("AI enhancement failed")
  }

  const output = result.result as {
    imageBase64: string
    imageMimeType: string
    description: string
  }

  const extension = output.imageMimeType.split("/")[1] || "jpg"
  const imageFile = base64ToFile(
    output.imageBase64,
    output.imageMimeType,
    `enhanced.${extension}`
  )

  return {
    description: output.description,
    imageFile,
  }
}

import { mastraClient } from "@/lib/mastra"

export interface GenerateModelResult {
  generatedImageFile: File
  studioFaceImageFile: File
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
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

export async function generateModel(
  faceImage: File,
  gender: string,
  bodyType: string,
  height: number
): Promise<GenerateModelResult> {
  const imageBase64 = await fileToBase64(faceImage)

  const workflow = mastraClient.getWorkflow("generateModelWorkflow")
  const run = await workflow.createRun()
  const result = await run.startAsync({
    inputData: {
      imageBase64,
      mimeType: faceImage.type,
      gender,
      bodyType,
      height,
    },
  })

  if (result.status !== "success") {
    throw new Error("Model generation failed")
  }

  const output = result.result as {
    imageBase64: string
    imageMimeType: string
    studioFaceBase64: string
    studioFaceMimeType: string
  }

  const fullBodyExt = output.imageMimeType.split("/")[1] || "jpg"
  const generatedImageFile = base64ToFile(
    output.imageBase64,
    output.imageMimeType,
    `model-fullbody.${fullBodyExt}`
  )

  const studioFaceExt = output.studioFaceMimeType.split("/")[1] || "jpg"
  const studioFaceImageFile = base64ToFile(
    output.studioFaceBase64,
    output.studioFaceMimeType,
    `model-studio-face.${studioFaceExt}`
  )

  return { generatedImageFile, studioFaceImageFile }
}

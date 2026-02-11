import { supabase } from './client'

const BUCKET_NAME = 'experience-photos'

export async function uploadPhoto(
  blob: Blob,
  userId: string,
  localId: string
): Promise<string> {
  const extension = blob.type === 'image/png' ? 'png' : 'jpg'
  const filePath = `${userId}/${localId}.${extension}`

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, {
      contentType: blob.type,
      upsert: true
    })

  if (error) {
    throw new Error(`Failed to upload photo: ${error.message}`)
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath)

  return urlData.publicUrl
}

export async function deletePhoto(userId: string, localId: string): Promise<void> {
  const extensions = ['jpg', 'png']

  for (const ext of extensions) {
    const filePath = `${userId}/${localId}.${ext}`
    await supabase.storage.from(BUCKET_NAME).remove([filePath])
  }
}

export async function getPhotoUrl(userId: string, localId: string): Promise<string | null> {
  const extensions = ['jpg', 'png']

  for (const ext of extensions) {
    const filePath = `${userId}/${localId}.${ext}`
    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath)

    const response = await fetch(data.publicUrl, { method: 'HEAD' })
    if (response.ok) {
      return data.publicUrl
    }
  }

  return null
}

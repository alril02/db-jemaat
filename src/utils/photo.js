// Foto contoh bawaan versi lama; diperlakukan sebagai "belum punya foto".
const SAMPLE_PHOTO = 'https://cdn.quasar.dev/img/avatar1.jpg'

export const cleanPhoto = (photo) => (!photo || photo === SAMPLE_PHOTO ? '' : photo)

// Potong tengah menjadi persegi dan perkecil, lalu kembalikan sebagai data URL JPEG.
export const resizePhoto = async (file, maxSize = 400) => {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const size = Math.min(side, maxSize)

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, size, size)
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', 0.85)
}

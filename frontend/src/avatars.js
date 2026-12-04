export const AVATARS = [
    'goku.jpeg',
    'luffy.jpeg',
    'zoro.jpeg',
    'nami.jpeg',
    'robin.jpg',
    'naruto.jpeg',
    'ichigo.jpeg',
    'sailormoon.jpeg',
    'asuka.webp',
    'shinji.jpeg',
    'rey.jpeg',
]

export const avatarSrc = file => `/${file}`

/** Valor de `avatar` quando o usuário enviou a própria foto (só no programa desktop). */
export const UPLOADED_AVATAR = 'upload'

/** Item "+" do carrossel, que só serve para enviar uma foto (nunca é salvo). */
export const ADD_AVATAR = '__add__'

/** Endereço da imagem de um avatar, considerando a foto enviada pelo usuário. */
export const userAvatarSrc = (user, file = user?.avatar) =>
    file === UPLOADED_AVATAR ? user?.avatarImage : avatarSrc(file)

/** Recorta a imagem no centro em quadrado e reduz para 256px, em JPEG. */
export async function prepareAvatarImage(file, size = 256) {
    const bitmap = await createImageBitmap(file)
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.88)
}

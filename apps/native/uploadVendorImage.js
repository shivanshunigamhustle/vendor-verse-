const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp'])

async function api(path, token, method = 'GET', body) {
  const response = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Image upload failed.')
  return data
}

export async function uploadProfileImage(asset, token, purpose = 'profile-photo') {
  const type = asset?.mimeType || (/\.png(?:$|\?)/i.test(asset?.uri || '') ? 'image/png' : /\.webp(?:$|\?)/i.test(asset?.uri || '') ? 'image/webp' : /\.jpe?g(?:$|\?)/i.test(asset?.uri || '') ? 'image/jpeg' : '')
  if (!allowed.has(type)) throw new Error('Choose a JPEG, PNG or WebP image.')
  const local = await fetch(asset.uri)
  if (!local.ok) throw new Error('Could not read the selected image.')
  const blob = await local.blob()
  const declared = await api('/files', token, 'POST', {
    purpose, originalName: asset.fileName || 'profile-image',
    contentType: type, sizeBytes: blob.size,
  })
  const uploaded = await fetch(declared.upload.url, {
    method: declared.upload.method || 'PUT', headers: declared.upload.headers || {}, body: blob,
  })
  if (!uploaded.ok) throw new Error('Could not upload the image to storage.')
  const fileId = declared.file.id
  await api(`/files/${encodeURIComponent(fileId)}/complete`, token, 'POST')
  for (let attempt = 0; attempt < 15; attempt++) {
    const file = await api(`/files/${encodeURIComponent(fileId)}`, token)
    if (file.scanStatus === 'clean') return fileId
    if (file.scanStatus === 'failed' || file.scanStatus === 'infected') throw new Error('The image could not be validated.')
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error('The image is still processing. Try saving again shortly.')
}

export const uploadVendorImage = (asset, token) => uploadProfileImage(asset, token, 'vendor-logo')

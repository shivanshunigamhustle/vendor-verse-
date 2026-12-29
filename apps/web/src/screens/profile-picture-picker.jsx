import { useEffect, useState } from 'react'
import { Avatar } from '../ui.jsx'

export default function ProfilePicturePicker({ name, imageUrl = '', onChange }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <div className="vv-agent-photo-picker">
    <div className="vv-agent-photo-preview">{preview || imageUrl ? <img src={preview || imageUrl} alt="Business profile picture" /> : <Avatar name={name || 'Profile'} size={72} />}</div>
    <div><h3>Profile picture</h3><p>{onChange ? 'Choose a JPEG, PNG or WebP image, then save your profile.' : 'Preview only. Your picture will not be saved yet.'}</p><div className="vv-agent-photo-actions"><label className="vv-agent-photo-select">{file || imageUrl ? 'Change photo' : 'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const selected = event.target.files?.[0] || null; setFile(selected); onChange?.(selected); event.target.value = '' }} /></label>{file && <button type="button" onClick={() => { setFile(null); onChange?.(null) }}>Cancel selection</button>}</div></div>
  </div>
}

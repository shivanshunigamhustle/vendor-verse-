import { useEffect, useState } from 'react'
import { Avatar } from '../ui.jsx'

export default function ProfilePicturePicker({ name }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <div className="vv-agent-photo-picker">
    <div className="vv-agent-photo-preview">{preview ? <img src={preview} alt="Selected profile preview" /> : <Avatar name={name || 'Profile'} size={72} />}</div>
    <div><h3>Profile picture</h3><p>Preview only. Your picture will not be saved yet.</p><div className="vv-agent-photo-actions"><label className="vv-agent-photo-select">{file ? 'Change photo' : 'Choose photo'}<input type="file" accept="image/*" onChange={(event) => { setFile(event.target.files?.[0] || null); event.target.value = '' }} /></label>{file && <button type="button" onClick={() => setFile(null)}>Remove</button>}</div></div>
  </div>
}

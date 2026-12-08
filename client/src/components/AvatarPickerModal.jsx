import { useState } from 'react';
import { PRESET_AVATARS } from '../utils/badges.js';

function resizeImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not read the selected image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not load the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function renderPresetAvatar(preset) {
  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, preset.bg1);
  grad.addColorStop(1, preset.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 88px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preset.glyph, size / 2, size / 2 + 4);
  return canvas.toDataURL('image/png');
}

/** Modal for uploading, selecting a preset, pasting a URL, or removing the profile picture. */
export default function AvatarPickerModal({ open, currentAvatar, userName, saving, onSave, onClose }) {
  const [preview, setPreview] = useState(currentAvatar || '');
  const [urlInput, setUrlInput] = useState(currentAvatar?.startsWith('http') ? currentAvatar : '');
  const [localError, setLocalError] = useState('');

  if (!open) return null;

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const dataUrl = await resizeImageFile(file);
      setPreview(dataUrl);
      setUrlInput('');
    } catch (err) {
      setLocalError(err.message);
    }
  };

  const handleSelectPreset = (preset) => {
    setLocalError('');
    setPreview(renderPresetAvatar(preset));
    setUrlInput('');
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!/^https?:\/\/\S+$/i.test(trimmed)) {
      setLocalError('Enter a valid URL starting with http:// or https://');
      return;
    }
    setLocalError('');
    setPreview(trimmed);
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="avatar-modal-title">
      <div className="dialog dialog-lg">
        <h3 id="avatar-modal-title">Change Profile Picture</h3>
        <p className="muted small">Upload an image, choose a starter avatar, or enter an image URL.</p>

        {localError && <div className="alert alert-error">{localError}</div>}

        <div className="avatar-preview-row">
          {preview ? (
            <img src={preview} alt={userName} className="avatar avatar-xl" />
          ) : (
            <div className="avatar avatar-xl">{userName.charAt(0).toUpperCase()}</div>
          )}
          <div className="avatar-upload-actions">
            <label className="btn btn-outline btn-sm upload-btn">
              Upload Photo
              <input type="file" accept="image/*" hidden onChange={handleFileChange} />
            </label>
            {preview && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setPreview('');
                  setUrlInput('');
                  setLocalError('');
                }}
              >
                Remove Picture
              </button>
            )}
          </div>
        </div>

        <div className="preset-avatars">
          <span className="field-label small">Or pick a preset avatar</span>
          <div className="preset-avatar-grid">
            {PRESET_AVATARS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="preset-avatar-btn"
                title={preset.label}
                aria-label={preset.label}
                style={{ background: `linear-gradient(135deg, ${preset.bg1}, ${preset.bg2})` }}
                onClick={() => handleSelectPreset(preset)}
              >
                {preset.glyph}
              </button>
            ))}
          </div>
        </div>

        <div className="field url-avatar-field">
          <label htmlFor="avatar-url-input">Image URL</label>
          <div className="inline-input-row">
            <input
              id="avatar-url-input"
              value={urlInput}
              placeholder="https://example.com/photo.jpg"
              onChange={(e) => setUrlInput(e.target.value)}
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={handleApplyUrl}>
              Preview
            </button>
          </div>
        </div>

        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onSave(preview)} disabled={saving}>
            {saving ? 'Saving...' : 'Save Picture'}
          </button>
        </div>
      </div>
    </div>
  );
}

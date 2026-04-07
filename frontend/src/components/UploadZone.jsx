import { Upload, X } from 'lucide-react'
import { useState } from 'react'

export function UploadZone({ onFileSelected, image, clearImage }) {
    const [isDragging, setIsDragging] = useState(false)

    const handleDragOver = (e) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setIsDragging(false)
        const file = e.dataTransfer.files?.[0]
        if (file && file.type.startsWith('image/')) {
            onFileSelected(file)
        }
    }

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0]
        if (file) {
            onFileSelected(file)
        }
    }

    if (image) {
        return (
            <div className="image-preview-wrapper">
                <img src={image} alt="Preview" className="preview-img" />
                <button onClick={clearImage} className="remove-btn">
                    <X size={20} />
                </button>
            </div>
        )
    }

    return (
        <div
            className={`upload-zone ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="upload-content">
                <Upload className="upload-icon" />
                <h3>Arrastra tu imagen aquí</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                    o selecciona un archivo de tu dispositivo
                </p>
                <label className="btn-upload">
                    Seleccionar Foto
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        hidden
                    />
                </label>
            </div>
        </div>
    )
}

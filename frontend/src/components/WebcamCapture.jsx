import { useState, useEffect, useRef } from 'react'
import { Camera, RefreshCw } from 'lucide-react'
import { detectFace } from '../services/api'

export function WebcamCapture({ onPhotoTaken }) {
    const videoRef = useRef(null)
    const canvasRef = useRef(null)
    const [stream, setStream] = useState(null)
    const [error, setError] = useState(null)
    const [isDetecting, setIsDetecting] = useState(true)
    const [detectionMsg, setDetectionMsg] = useState('Buscando rostro...')
    const detectionInterval = useRef(null)

    useEffect(() => {
        let activeStream = null;
        async function setupCamera() {
            try {
                const s = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: "user" } 
                })
                activeStream = s;
                setStream(s)
                if (videoRef.current) {
                    videoRef.current.srcObject = s
                }
            } catch (err) {
                console.error("Error accessing camera:", err)
                setError('No se pudo acceder a la cámara. Revisa los permisos.')
            }
        }
        setupCamera()

        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(track => track.stop())
            }
            if (detectionInterval.current) {
                clearInterval(detectionInterval.current)
            }
        }
    }, [])

    useEffect(() => {
        if (!stream || !isDetecting) return;

        detectionInterval.current = setInterval(async () => {
            if (!videoRef.current || !canvasRef.current) return;

            const video = videoRef.current;
            const canvas = canvasRef.current;
            
            // Set canvas dimensions to match video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            const context = canvas.getContext('2d');
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            canvas.toBlob(async (blob) => {
                if (!blob) return;
                
                try {
                    // Create a File object from the blob to send it
                    const file = new File([blob], "capture.jpg", { type: "image/jpeg" })
                    const result = await detectFace(file)
                    
                    if (result.success && isDetecting) {
                        setIsDetecting(false)
                        setDetectionMsg('¡Rostro detectado! Procesando...')
                        clearInterval(detectionInterval.current)
                        
                        // Wait a tiny bit so the user sees the success message
                        setTimeout(() => {
                            if (stream) {
                                stream.getTracks().forEach(track => track.stop())
                            }
                            onPhotoTaken(file)
                        }, 800)
                    }
                } catch (e) {
                    console.error("Error detecting face:", e)
                }
            }, 'image/jpeg', 0.8)
            
        }, 1000)

        return () => {
            if (detectionInterval.current) {
                clearInterval(detectionInterval.current)
            }
        }
    }, [stream, isDetecting, onPhotoTaken])

    const handleManualCapture = () => {
        if (!videoRef.current || !canvasRef.current) return;
        setIsDetecting(false);
        clearInterval(detectionInterval.current);
        
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
            if (!blob) return;
            const file = new File([blob], "manual_capture.jpg", { type: "image/jpeg" })
            if (stream) {
                stream.getTracks().forEach(track => track.stop())
            }
            onPhotoTaken(file)
        }, 'image/jpeg', 0.9)
    }

    return (
        <div className="webcam-container">
            {error ? (
                <div className="webcam-error">
                    <p>{error}</p>
                </div>
            ) : (
                <>
                    <div className="video-wrapper">
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            playsInline 
                            muted
                            className="webcam-video"
                        />
                        {/* Hidden canvas for taking snapshots */}
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                        
                        {isDetecting && (
                            <div className="face-scan-overlay">
                                <div className="scan-line"></div>
                            </div>
                        )}
                    </div>
                    
                    <div className="webcam-warning" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '1rem', padding: '0 1rem' }}>
                        <span style={{color: 'var(--brand-primary)'}}>✨ Tip:</span> Para un análisis 100% preciso, quítate los lentes oscuros y ubícate en un lugar con buena iluminación natural.
                    </div>
                    
                    <div className="webcam-controls">
                        <p className={`detection-status ${!isDetecting ? 'success' : ''}`}>
                            {isDetecting ? <RefreshCw className="spin-icon" size={16} /> : null}
                            {detectionMsg}
                        </p>
                        
                        <button 
                            className="btn-manual-capture" 
                            onClick={handleManualCapture}
                        >
                            <Camera size={20} />
                            Capturar Manualmente
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}

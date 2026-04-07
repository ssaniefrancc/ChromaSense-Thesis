export const analyzeImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('http://localhost:5000/api/analyze', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error('Error en el análisis');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
};

export const detectFace = async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('http://localhost:5000/api/detect_face', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            return { success: false };
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error in face detection:', error);
        return { success: false };
    }
};

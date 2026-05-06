export const analyzeImage = async (file, sessionId = null) => {
    const formData = new FormData();
    formData.append('image', file);
    if (sessionId) {
        formData.append('sessionId', sessionId);
    }

    try {
        const response = await fetch(`/api/analyze`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            let errorMessage = 'Error en el análisis';
            try {
                const errorData = await response.json();
                if (errorData.error) {
                    errorMessage = errorData.error;
                }
            } catch (e) {
                // Ignore json parsing error
            }
            throw new Error(errorMessage);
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
        const response = await fetch(`/api/detect_face`, {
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

export const createSession = async (userName, surveyData) => {
    try {
        const response = await fetch(`/api/sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName, surveyData }),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating session:', error);
        return { success: false };
    }
};

export const submitFeedback = async (sessionId, rating, comments) => {
    try {
        const response = await fetch(`/api/sessions/${sessionId}/feedback`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating, comments }),
        });
        return await response.json();
    } catch (error) {
        console.error('Error submitting feedback:', error);
        return { success: false };
    }
};


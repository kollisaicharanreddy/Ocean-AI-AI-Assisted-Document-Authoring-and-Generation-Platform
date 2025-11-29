const API_URL = "http://localhost:8000";

async function def_request(endpoint, method = "GET", body = null) {
    const headers = {
        "Content-Type": "application/json",
    };

    const token = localStorage.getItem("token");
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
        method,
        headers,
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, config);
    
    if (response.status === 401) {
        localStorage.removeItem("token");
        window.location.reload();
        return;
    }

    return response;
}

const api = {
    login: async (username, password) => {
        const formData = new FormData();
        formData.append("username", username);
        formData.append("password", password);
        
        const response = await fetch(`${API_URL}/token`, {
            method: "POST",
            body: formData,
        });
        return response;
    },

    register: async (username, password) => {
        return def_request("/users/", "POST", { username, password });
    },

    getProjects: async () => {
        const res = await def_request("/projects/");
        return res.json();
    },

    createProject: async (title, document_type) => {
        const res = await def_request("/projects/", "POST", { title, document_type });
        return res.json();
    },

    getProject: async (id) => {
        const res = await def_request(`/projects/${id}`);
        return res.json();
    },

    createSection: async (projectId, section) => {
        const res = await def_request(`/projects/${projectId}/sections/`, "POST", section);
        return res.json();
    },

    updateSection: async (sectionId, section) => {
        const res = await def_request(`/sections/${sectionId}`, "PUT", section);
        return res.json();
    },

    generateOutline: async (topic, docType) => {
        const res = await def_request(`/generate/outline?topic=${encodeURIComponent(topic)}&doc_type=${docType}`, "POST");
        return res.json();
    },

    generateContent: async (sectionId, prompt) => {
        const res = await def_request("/generate/content", "POST", { section_id: sectionId, prompt });
        return res.json();
    },

    refineContent: async (sectionId, currentContent, instruction) => {
        const res = await def_request("/refine/content", "POST", { 
            section_id: sectionId, 
            current_content: currentContent, 
            instruction 
        });
        return res.json();
    },
    
    exportProject: (projectId) => {
        const token = localStorage.getItem("token");
        window.location.href = `${API_URL}/projects/${projectId}/export?token=${token}`; // Note: Token in URL is not ideal for security but simple for download link. 
        // Better approach: fetch blob and download.
    },
    
    downloadProject: async (projectId, title, type) => {
        const res = await def_request(`/projects/${projectId}/export`);
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title}.${type}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
    }
};

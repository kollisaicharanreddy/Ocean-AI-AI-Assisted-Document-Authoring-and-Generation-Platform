const app = document.getElementById('app');
const authLinks = document.getElementById('auth-links');
const userLinks = document.getElementById('user-links');

function updateNav() {
    const token = localStorage.getItem('token');
    if (token) {
        authLinks.style.display = 'none';
        userLinks.style.display = 'flex';
    } else {
        authLinks.style.display = 'flex';
        userLinks.style.display = 'none';
    }
}

document.getElementById('logout-link').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    updateNav();
    renderLogin();
});

document.getElementById('login-link').addEventListener('click', (e) => {
    e.preventDefault();
    renderLogin();
});

document.getElementById('register-link').addEventListener('click', (e) => {
    e.preventDefault();
    renderRegister();
});

document.getElementById('dashboard-link').addEventListener('click', (e) => {
    e.preventDefault();
    renderDashboard();
});

function renderLogin() {
    app.innerHTML = `
        <div class="card" style="max-width: 400px; margin: 0 auto;">
            <h2>Login</h2>
            <form id="login-form">
                <div class="form-group">
                    <label>Username</label>
                    <input type="text" id="username" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="password" required>
                </div>
                <button type="submit">Login</button>
            </form>
        </div>
    `;

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = e.target.username.value;
        const password = e.target.password.value;
        
        try {
            const res = await api.login(username, password);
            if (res.ok) {
                const data = await res.json();
                localStorage.setItem('token', data.access_token);
                updateNav();
                renderDashboard();
            } else {
                alert('Login failed');
            }
        } catch (err) {
            console.error(err);
            alert('Error logging in');
        }
    });
}

function renderRegister() {
    app.innerHTML = `
        <div class="card" style="max-width: 400px; margin: 0 auto;">
            <h2>Register</h2>
            <form id="register-form">
                <div class="form-group">
                    <label>Username</label>
                    <input type="text" id="username" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="password" required>
                </div>
                <button type="submit">Register</button>
            </form>
        </div>
    `;

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = e.target.username.value;
        const password = e.target.password.value;
        
        try {
            const res = await api.register(username, password);
            if (res.ok) {
                alert('Registration successful! Please login.');
                renderLogin();
            } else {
                alert('Registration failed');
            }
        } catch (err) {
            console.error(err);
            alert('Error registering');
        }
    });
}

async function renderDashboard() {
    const projects = await api.getProjects();
    
    app.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <h2>My Projects</h2>
            <button id="new-project-btn">New Project</button>
        </div>
        <div class="project-list">
            ${projects.map(p => `
                <div class="project-card" onclick="renderProject(${p.id})">
                    <h3>${p.title}</h3>
                    <p>Type: ${p.document_type}</p>
                    <p>Created: ${new Date(p.created_at).toLocaleDateString()}</p>
                </div>
            `).join('')}
        </div>
    `;

    document.getElementById('new-project-btn').addEventListener('click', renderNewProject);
}

function renderNewProject() {
    app.innerHTML = `
        <div class="card">
            <h2>Create New Project</h2>
            <form id="new-project-form">
                <div class="form-group">
                    <label>Project Title</label>
                    <input type="text" id="title" required>
                </div>
                <div class="form-group">
                    <label>Document Type</label>
                    <select id="type">
                        <option value="docx">Word Document (.docx)</option>
                        <option value="pptx">PowerPoint Presentation (.pptx)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Topic / Prompt</label>
                    <textarea id="topic" rows="3" placeholder="e.g. A market analysis of the EV industry in 2025"></textarea>
                </div>
                <button type="button" id="suggest-outline-btn" class="secondary">AI Suggest Outline</button>
                
                <div id="outline-container" style="margin-top: 1rem;">
                    <label>Outline / Slides (One per line)</label>
                    <textarea id="outline" rows="10" required></textarea>
                </div>
                
                <div style="margin-top: 1rem;">
                    <button type="submit">Create Project</button>
                    <button type="button" class="secondary" onclick="renderDashboard()">Cancel</button>
                </div>
            </form>
        </div>
    `;

    document.getElementById('suggest-outline-btn').addEventListener('click', async () => {
        const topic = document.getElementById('topic').value;
        const type = document.getElementById('type').value;
        if (!topic) {
            alert('Please enter a topic first');
            return;
        }
        
        const btn = document.getElementById('suggest-outline-btn');
        btn.textContent = 'Generating...';
        btn.disabled = true;
        
        try {
            const outline = await api.generateOutline(topic, type);
            document.getElementById('outline').value = outline.join('\n');
        } catch (err) {
            alert('Error generating outline');
        } finally {
            btn.textContent = 'AI Suggest Outline';
            btn.disabled = false;
        }
    });

    document.getElementById('new-project-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('title').value;
        const type = document.getElementById('type').value;
        const outlineText = document.getElementById('outline').value;
        
        try {
            const project = await api.createProject(title, type);
            
            const sections = outlineText.split('\n').filter(line => line.trim());
            for (let i = 0; i < sections.length; i++) {
                await api.createSection(project.id, {
                    title: sections[i].trim(),
                    order_index: i,
                    content: ""
                });
            }
            
            renderProject(project.id);
        } catch (err) {
            console.error(err);
            alert('Error creating project');
        }
    });
}

let currentProject = null;

async function renderProject(id) {
    const project = await api.getProject(id);
    currentProject = project;
    // Sort sections
    project.sections.sort((a, b) => a.order_index - b.order_index);
    
    app.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <h2>${project.title} (${project.document_type})</h2>
            <div>
                <button onclick="renderDashboard()" class="secondary">Back</button>
                <button onclick="exportProject(${project.id}, '${project.title}', '${project.document_type}')">Export</button>
            </div>
        </div>
        
        <div id="sections-container">
            ${project.sections.map(section => renderSectionHTML(section)).join('')}
        </div>
    `;
}

function renderSectionHTML(section) {
    return `
        <div class="editor-section" id="section-${section.id}">
            <h3>${section.title}</h3>
            <div class="content-area">
                <textarea id="content-${section.id}" rows="5" style="width: 100%; margin-bottom: 0.5rem;">${section.content || ''}</textarea>
            </div>
            <div class="editor-controls">
                <button onclick="generateContent(${section.id})" class="secondary">Generate/Regenerate</button>
                <button onclick="saveSection(${section.id})">Save</button>
            </div>
            <div style="margin-top: 1rem; border-top: 1px solid #eee; padding-top: 0.5rem;">
                <label>Refine with AI</label>
                <div style="display: flex; gap: 0.5rem;">
                    <input type="text" id="refine-prompt-${section.id}" placeholder="e.g. Make it more formal">
                    <button onclick="refineContent(${section.id})" class="secondary">Refine</button>
                </div>
            </div>
        </div>
    `;
}

async function generateContent(sectionId) {
    const btn = document.querySelector(`#section-${sectionId} button`);
    const originalText = btn.textContent;
    btn.textContent = "Generating...";
    btn.disabled = true;
    
    try {
        const res = await api.generateContent(sectionId);
        document.getElementById(`content-${sectionId}`).value = res.content;
        // Update local state
        const section = currentProject.sections.find(s => s.id === sectionId);
        if (section) section.content = res.content;
    } catch (err) {
        alert('Error generating content');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

async function refineContent(sectionId) {
    const instruction = document.getElementById(`refine-prompt-${sectionId}`).value;
    const currentContent = document.getElementById(`content-${sectionId}`).value;
    
    if (!instruction) return;
    
    try {
        const res = await api.refineContent(sectionId, currentContent, instruction);
        document.getElementById(`content-${sectionId}`).value = res.refined_content;
        // Update local state
        const section = currentProject.sections.find(s => s.id === sectionId);
        if (section) section.content = res.refined_content;
    } catch (err) {
        alert('Error refining content');
    }
}

async function saveSection(sectionId) {
    const content = document.getElementById(`content-${sectionId}`).value;
    const section = currentProject.sections.find(s => s.id === sectionId);
    
    if (!section) return;
    
    try {
        await api.updateSection(sectionId, {
            title: section.title,
            order_index: section.order_index,
            content: content
        });
        section.content = content;
        alert('Saved!');
    } catch (err) {
        console.error(err);
        alert('Error saving section');
    }
}

async function exportProject(id, title, type) {
    await api.downloadProject(id, title, type);
}

// Initial Load
if (localStorage.getItem('token')) {
    updateNav();
    renderDashboard();
} else {
    renderLogin();
}

# AI-Assisted Document Authoring and Generation Platform

This is a full-stack web application that allows users to generate, refine, and export structured business documents (Word .docx and PowerPoint .pptx) using AI (Gemini API).

## Features

*   **User Authentication:** Secure login and registration.
*   **Project Management:** Create and manage multiple document projects.
*   **Document Configuration:** Support for Word and PowerPoint formats.
*   **AI Content Generation:** Generate content for sections/slides using Gemini API.
*   **Interactive Refinement:** Refine generated content with custom prompts.
*   **Export:** Download documents in .docx or .pptx format.
*   **AI Outline Suggestion:** Automatically generate outlines based on a topic.

## Tech Stack

*   **Backend:** FastAPI, SQLite, SQLAlchemy, Python-Jose (JWT)
*   **Frontend:** Vanilla HTML/CSS/JS (Single Page Application)
*   **AI:** Google Gemini API (`google-generativeai`)
*   **Document Processing:** `python-docx`, `python-pptx`

## Setup Instructions

### Prerequisites

*   Python 3.8+
*   Google Gemini API Key

### Backend Setup

1.  Navigate to the `backend` directory:
    ```bash
    cd backend
    ```

2.  Create a virtual environment (optional but recommended):
    ```bash
    python -m venv venv
    # Windows
    venv\Scripts\activate
    # Linux/Mac
    source venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

4.  Create a `.env` file in the `backend` directory and add your Gemini API Key:
    ```
    GEMINI_API_KEY=your_api_key_here
    ```
    *Note: You can also update `SECRET_KEY` in `auth.py` for production security.*

5.  Run the server:
    ```bash
    uvicorn main:app --reload
    ```
    The API will be available at `http://localhost:8000`.

### Frontend Setup

1.  Navigate to the `frontend` directory:
    ```bash
    cd frontend
    ```

2.  Open `index.html` in your browser.
    *   You can simply double-click the file, or serve it using a simple HTTP server for better experience (e.g., `python -m http.server 5500`).

## Usage Guide

1.  **Register:** Create a new account.
2.  **Login:** Log in with your credentials.
3.  **Create Project:**
    *   Click "New Project".
    *   Enter a title and select type (Word or PowerPoint).
    *   Enter a topic and click "AI Suggest Outline" to get a structure.
    *   Edit the outline if needed and click "Create Project".
4.  **Generate Content:**
    *   In the editor, click "Generate/Regenerate" for each section to create content.
5.  **Refine:**
    *   Enter instructions (e.g., "Make it shorter") and click "Refine" to update a section.
6.  **Export:**
    *   Click the "Export" button to download the final file.

## Project Structure

```
Ocean AI/
├── backend/
│   ├── main.py           # FastAPI entry point
│   ├── models.py         # Database models
│   ├── schemas.py        # Pydantic schemas
│   ├── database.py       # DB connection
│   ├── auth.py           # Authentication logic
│   ├── llm_service.py    # Gemini API integration
│   ├── document_service.py # Docx/Pptx generation
│   └── requirements.txt  # Python dependencies
├── frontend/
│   ├── index.html        # Main HTML file
│   ├── style.css         # Styles
│   ├── app.js            # Application logic
│   └── api.js            # API wrapper
└── README.md             # Documentation
```

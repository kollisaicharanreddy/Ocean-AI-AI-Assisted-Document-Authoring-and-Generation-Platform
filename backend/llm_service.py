import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
if API_KEY:
    genai.configure(api_key=API_KEY)

def generate_content(prompt: str, context: str = "") -> str:
    if not API_KEY:
        return "Error: GEMINI_API_KEY not found in environment variables. Please set it in .env file."
    
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    full_prompt = f"Context: {context}\n\nTask: {prompt}"
    
    try:
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        return f"Error generating content: {str(e)}"

def refine_content(current_content: str, instruction: str) -> str:
    if not API_KEY:
        return "Error: GEMINI_API_KEY not found."
        
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    prompt = f"""
    Original Content:
    {current_content}
    
    Instruction:
    {instruction}
    
    Please rewrite the content following the instruction. Return only the rewritten content.
    """
    
    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return f"Error refining content: {str(e)}"

def suggest_outline(topic: str, doc_type: str) -> list:
    if not API_KEY:
        return ["Error: API Key missing"]
    
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    if doc_type == "docx":
        prompt = f"Generate a structured outline for a business document about '{topic}'. Return only a list of section headers, one per line."
    else:
        prompt = f"Generate a list of slide titles for a presentation about '{topic}'. Return only a list of titles, one per line."
        
    try:
        response = model.generate_content(prompt)
        lines = response.text.strip().split('\n')
        # Clean up numbering if present (e.g. "1. Introduction" -> "Introduction")
        cleaned_lines = []
        for line in lines:
            line = line.strip()
            if not line: continue
            # Simple heuristic to remove leading numbers/bullets
            if line[0].isdigit() or line[0] in ['-', '*', '•']:
                parts = line.split(' ', 1)
                if len(parts) > 1:
                    cleaned_lines.append(parts[1].strip())
                else:
                    cleaned_lines.append(line)
            else:
                cleaned_lines.append(line)
        return cleaned_lines
    except Exception as e:
        return [f"Error: {str(e)}"]

from fastapi import FastAPI, Depends, HTTPException, status, Response
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import models, schemas, database, auth, llm_service, document_service

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth Endpoints
@app.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/users/", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(username=user.username, hashed_password=hashed_password)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# Project Endpoints
@app.get("/projects/", response_model=List[schemas.Project])
def read_projects(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    return current_user.projects

@app.post("/projects/", response_model=schemas.Project)
def create_project(project: schemas.ProjectCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = models.Project(**project.dict(), owner_id=current_user.id)
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project

@app.get("/projects/{project_id}", response_model=schemas.Project)
def read_project(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id, models.Project.owner_id == current_user.id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

# Section Endpoints
@app.post("/projects/{project_id}/sections/", response_model=schemas.Section)
def create_section(project_id: int, section: schemas.SectionCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id, models.Project.owner_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db_section = models.Section(**section.dict(), project_id=project_id)
    db.add(db_section)
    db.commit()
    db.refresh(db_section)
    return db_section

@app.put("/sections/{section_id}", response_model=schemas.Section)
def update_section(section_id: int, section_update: schemas.SectionCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    section = db.query(models.Section).join(models.Project).filter(models.Section.id == section_id, models.Project.owner_id == current_user.id).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    section.title = section_update.title
    section.content = section_update.content
    section.order_index = section_update.order_index
    db.commit()
    db.refresh(section)
    return section

# AI Endpoints
@app.post("/generate/outline")
def generate_outline(topic: str, doc_type: str, current_user: models.User = Depends(auth.get_current_user)):
    return llm_service.suggest_outline(topic, doc_type)

@app.post("/generate/content")
def generate_section_content(request: schemas.GenerateRequest, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    section = db.query(models.Section).join(models.Project).filter(models.Section.id == request.section_id, models.Project.owner_id == current_user.id).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    context = f"Project Title: {section.project.title}. Section Title: {section.title}."
    prompt = request.prompt if request.prompt else f"Write content for the section '{section.title}'."
    
    content = llm_service.generate_content(prompt, context)
    
    section.content = content
    db.commit()
    return {"content": content}

@app.post("/refine/content")
def refine_section_content(request: schemas.RefineRequest, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    section = db.query(models.Section).join(models.Project).filter(models.Section.id == request.section_id, models.Project.owner_id == current_user.id).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
        
    refined_content = llm_service.refine_content(request.current_content, request.instruction)
    
    # Save refinement history
    refinement = models.Refinement(
        section_id=section.id,
        prompt=request.instruction,
        original_content=request.current_content,
        refined_content=refined_content
    )
    db.add(refinement)
    
    section.content = refined_content
    db.commit()
    
    return {"refined_content": refined_content}

# Export Endpoints
@app.get("/projects/{project_id}/export")
def export_project(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id, models.Project.owner_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if project.document_type == "docx":
        file_stream = document_service.create_docx(project)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"{project.title}.docx"
    elif project.document_type == "pptx":
        file_stream = document_service.create_pptx(project)
        media_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        filename = f"{project.title}.pptx"
    else:
        raise HTTPException(status_code=400, detail="Invalid document type")
        
    return Response(content=file_stream.getvalue(), media_type=media_type, headers={"Content-Disposition": f"attachment; filename={filename}"})

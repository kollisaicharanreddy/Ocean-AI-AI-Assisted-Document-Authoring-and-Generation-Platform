from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    class Config:
        from_attributes = True

class RefinementBase(BaseModel):
    prompt: str
    original_content: str
    refined_content: str
    comment: Optional[str] = None
    feedback: Optional[str] = None

class RefinementCreate(RefinementBase):
    pass

class Refinement(RefinementBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

class SectionBase(BaseModel):
    title: str
    content: Optional[str] = ""
    order_index: int

class SectionCreate(SectionBase):
    pass

class Section(SectionBase):
    id: int
    refinements: List[Refinement] = []
    class Config:
        from_attributes = True

class ProjectBase(BaseModel):
    title: str
    document_type: str

class ProjectCreate(ProjectBase):
    pass

class Project(ProjectBase):
    id: int
    owner_id: int
    created_at: datetime
    sections: List[Section] = []
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class GenerateRequest(BaseModel):
    section_id: int
    prompt: Optional[str] = None # For refinement or initial generation context

class RefineRequest(BaseModel):
    section_id: int
    instruction: str
    current_content: str

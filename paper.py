from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class PaperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    project_name: str | None = None
    owner_id: UUID
    filename: str
    file_size: int
    content_type: str
    status: str
    created_at: datetime

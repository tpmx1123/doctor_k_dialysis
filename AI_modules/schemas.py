from pydantic import BaseModel, Field
from typing import List, Optional
from typing import Union, Optional
from datetime import date

NullableFloat = Union[float, str, None]

class LabValues(BaseModel):
    creatinine: Optional[float] = None
    bloodUrea: Optional[float] = None
    hemoglobin: Optional[float] = None
    potassium: Optional[float] = None
    egfr: Optional[float] = None
    sodium: Optional[float] = None
    phosphorus: Optional[float] = None
    calcium: Optional[float] = None
    albumin: Optional[float] = None
    date_of_test: Optional[str] = None
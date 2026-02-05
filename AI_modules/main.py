from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from services import extract_text_from_image, get_llm
from PIL import Image
import io
from schemas import LabValues
from langchain_core.output_parsers import PydanticOutputParser
from prompts import prompt

parse = PydanticOutputParser(pydantic_object=LabValues)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def read_root():
    return {"Hello": "World"}

@app.post("/extract-text")
def process_image(files: List[UploadFile] = File(...)):
    results =[]
    
    for file in files:
        text = extract_text_from_image(file)
        results.append({"filename": file.filename, "extracted_text": text})
    print(type(results))
    text = "".join([r["extracted_text"] for r in results])
    # return results

    llm = get_llm()
    result = llm.invoke(prompt.format_messages(extracted_text=text))
    parsed_output = parse.parse(result.content)
    # print(parsed_output, type(parsed_output), parsed_output.dict())
    return parsed_output.dict()



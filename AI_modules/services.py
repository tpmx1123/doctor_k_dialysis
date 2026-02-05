import io, os
from PIL import Image
from langchain_groq import ChatGroq
from langchain_core.output_parsers import PydanticOutputParser
import tempfile
from pdf2image import convert_from_path

from dotenv import load_dotenv
load_dotenv()

POPPLER_PATH = r"C:\poppler\poppler-25.12.0\Library\bin"
TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

import pytesseract
pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH

def get_llm():
    groq_api_key = os.getenv("GROQ_API_KEY")
    llm = ChatGroq(groq_api_key=groq_api_key,model_name="llama-3.1-8b-instant")
    return llm



def extract_text_from_image(raw_file):
    file_name = raw_file.filename.lower()
    file_bytes = raw_file.file.read()

    if file_name.endswith((".png", ".jpg", ".jpeg", ".webp")):
        image = Image.open(io.BytesIO(file_bytes))
        text = pytesseract.image_to_string(image)
        return text
    
    elif file_name.endswith(".pdf"):
        text = ""
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(file_bytes)
            pdf_path = tmp.name

        pages = convert_from_path(pdf_path, poppler_path=POPPLER_PATH)
        for page in pages:
            text += pytesseract.image_to_string(page)

        return text
    else:
        raise ValueError("Unsupported file type. Please upload an image or PDF file.")

        




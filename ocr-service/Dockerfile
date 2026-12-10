FROM python:3.11-slim

# Install Tesseract OCR binary and OpenCV runtime libraries for cloud OCR
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY ocr_engine.py server.py ./

ENV OCR_HOST=0.0.0.0
ENV OCR_PORT=8000
ENV TESSERACT_CMD=/usr/bin/tesseract

EXPOSE 8000

CMD ["python", "server.py"]

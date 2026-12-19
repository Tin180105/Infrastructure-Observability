FROM python:3.12-slim
WORKDIR /srv
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
# Volume mới được tạo sẽ lấy quyền sở hữu của thư mục này, nhờ vậy user nobody ghi được SQLite
RUN mkdir /data && chown nobody:nogroup /data
ENV DB_PATH=/data/lab.db
USER nobody
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

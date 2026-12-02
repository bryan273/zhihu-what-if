FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PORT=8080
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8080
# gthread: LLM calls are slow I/O, a few threads per worker is enough
CMD gunicorn app:app --bind 0.0.0.0:${PORT} --workers 2 --threads 8 --timeout 180

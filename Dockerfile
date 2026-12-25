FROM node:24-bookworm-slim AS build
WORKDIR /build
COPY package*.json ./
RUN npm ci
COPY *.ts *.tsx tsconfig.json index.html style.css ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m guru && mkdir /data && chown guru /data
COPY server.py mathcheck.py 001.sql ./
COPY --from=build /build/dist ./dist
USER guru
ENV DB_PATH=/data/guru.db
EXPOSE 8000
CMD ["python","-m","uvicorn","server:app","--host","0.0.0.0","--port","8000","--no-access-log"]

FROM node:24-slim
WORKDIR /app

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/* \
  && npm ci \
  && DATABASE_URL="postgresql://biblio:secret@db:5432/biblioteca?schema=public" npx prisma generate

COPY src ./src
RUN mkdir -p uploads/portadas

EXPOSE 4001
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]

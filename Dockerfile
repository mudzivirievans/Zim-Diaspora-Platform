# Multi-stage build for production
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY client/package*.json ./client/

# Install dependencies
RUN npm install
RUN cd client && npm install && cd ..

# Copy source files
COPY . .

# Build client
RUN cd client && npm run build && cd ..

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files and install production dependencies
COPY package*.json ./
RUN npm install --production

# Copy built files
COPY --from=builder /app/server ./server
COPY --from=builder /app/client/build ./client/build

EXPOSE 5000

CMD ["node", "server/index.js"]






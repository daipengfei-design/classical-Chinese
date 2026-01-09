# Use Node.js as the base image
FROM docker.1ms.run/node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

# Build the application
RUN npm run build

# Use a smaller base image for production
FROM docker.1ms.run/node:20-alpine

WORKDIR /app

# Copy only necessary files from the builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
# Also need to copy migrations if running them inside docker
COPY --from=builder /app/src/migrations ./src/migrations

# Expose the port the app runs on
EXPOSE 3000

# Set environment variables (defaults)
ENV NODE_ENV=production

# Command to run the application
CMD ["npm", "run", "start:prod"]

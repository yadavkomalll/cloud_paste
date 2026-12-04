server {
   listen 80;
   server_name _;
   root /usr/share/nginx/html;
   index index.html;
   location /api/ {
        proxy_pass http://backend:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    location / {
       try_files $uri $uri/ /index.html;
    }
} | sudo tee /opt/cloud-paste/frontend/nginx.conf > /dev/null




FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./

RUN npm install 
COPY . .' 
ARG VITE_API_URL=/api'
ENV VITE_API_URL=$VITE_API_URL' 
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"] | sudo tee /opt/cloud-paste/frontend/Dockerfile > /dev/null

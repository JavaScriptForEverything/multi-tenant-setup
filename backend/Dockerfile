# ---------- Base ----------
FROM node:20-alpine AS base
WORKDIR /app
COPY package.json yarn.lock ./
# RUN yarn install --frozen-lockfile
RUN yarn install 

# ---------- DEV ----------
FROM base AS dev
COPY . .
EXPOSE 5000
CMD ["yarn", "dev"]

# ---------- BUILD ----------
FROM base AS build
COPY . .
RUN yarn build

# ---------- PROD ----------
FROM node:20-alpine AS prod
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "dist/bootstrap/server.bootstrap.js"]


# # ---------- Base ----------
# FROM node:20-alpine AS base
# WORKDIR /app
# COPY package.json yarn.lock ./

# # ---------- Dev ----------
# FROM base AS dev
# RUN yarn install
# COPY . .
# EXPOSE 5000
# CMD ["yarn", "dev"]

# # ---------- Production ----------
# FROM base AS prod
# RUN yarn install --frozen-lockfile --production
# COPY . .
# RUN yarn build
# EXPOSE 5000
# CMD ["node", "dist/bootstrap/server.bootstrap.js"]



# # FROM node:lts-alpine
# FROM node:20-alpine
# WORKDIR /app
# COPY package.json yarn.lock  ./
# RUN npm install
# COPY . .
# EXPOSE 2000
# ENTRYPOINT [ "yarn" ]
# CMD [ "dev" ]

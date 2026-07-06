// src/bootstrap/app.bootstrap.ts
import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import cookieSession from "cookie-session";
import { router as routes } from "@/routes";
import { corsOptions, cookieSessionOption, rateLimitOption } from "@/config";
import * as errorController from "@/shared/errors";

import passport from "./passport.bootstrap";


export const app = express();

// trust proxy for rate limiting & cookies
app.set("trust proxy", 1);

// rate limit
app.use(rateLimit(rateLimitOption));

// cors & logger
app.use(cors(corsOptions));
app.use(morgan("dev"));

// parse body
app.use(express.json({ limit: "20mb" }));

// subdomain middleware
app.use((req, res, next) => {
  req.subdomain = req.get("x-sub-domain") || req.subdomains[0] || "";
  next();
});

// cookie session & passport
app.use(cookieSession(cookieSessionOption));
app.use(passport.initialize());

// register routes
app.use(routes);

// handle 404 & global errors
app.all(/.*/, errorController.routeNotFound);
app.use(errorController.globalErrorHandler);

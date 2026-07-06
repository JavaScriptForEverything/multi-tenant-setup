import 'dotenv/config'
import { config } from '@/config/'
import { CorsOptions } from 'cors'

const commonHeaders = {
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Frontend-Token', 'X-Sub-Domain'],
  exposedHeaders: ['X-Frontend-Token', 'X-Sub-Domain'],
}

export const prodCorsOptions: CorsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true) // allow Postman, server-to-server
    const allowedPattern = /^https:\/\/([a-z0-9-]+\.)*bizlyne\.com$/i
    const sslcommerzPattern = /^https:\/\/([a-z0-9-]+\.)*sslcommerz\.com$/i
    if (allowedPattern.test(origin) || sslcommerzPattern.test(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS: ' + origin))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  ...commonHeaders,
}

const devCorsOptions: CorsOptions = {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  ...commonHeaders,
}

export const corsOptions = config.nodeEnv === 'production' ? prodCorsOptions : devCorsOptions



/*
import 'dotenv/config'
import config from '@/app/config/'
import { CorsOptions } from 'cors'


export const prodCorsOptions: CorsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true) // allow Postman, server-to-server

    const allowedPattern = /^https:\/\/([a-z0-9-]+\.)*bizlyne\.com$/i
    const sslcommerzPattern = /^https:\/\/([a-z0-9-]+\.)*sslcommerz\.com$/i

    if (allowedPattern.test(origin) || sslcommerzPattern.test(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS: ' + origin))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,

  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Frontend-Token', 'X-Sub-Domain'],
  exposedHeaders: ['X-Frontend-Token', 'X-Sub-Domain'],
}

const devCorsOptions = { 																	// <= fetch(`${backendOrigin}/auth/login`, { credentials: 'include' })
  origin: true, 																					// => if request comes from abc then response header will be abc
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], 
  credentials: true,
}

export const corsOptions = config.node_env === 'production' ? prodCorsOptions : devCorsOptions



*/
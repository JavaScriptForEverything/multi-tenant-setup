// src/infrastructure/database/database.ts
import { Request } from 'express'
import type { Connection, Document, Model, Schema } from 'mongoose'

import { getMainConnection, getSubDomainConnection } from './connectionManager'
import { sanitizeSchema } from './sanitize'


export const getDatabaseConnection = async (req: Request) => {
  const subdomain = req.get("x-sub-domain")?.trim();
  
  return subdomain ? await getSubDomainConnection(subdomain) : await getMainConnection();
}


export const getModel = <D extends Document, M extends Model<D> = Model<D>>( connection: Connection, modelName: string, schema: Schema<D, M>): M => {
  schema.plugin(sanitizeSchema)
  return (connection.models[modelName] || connection.model<D, M>(modelName, schema))  as M
}

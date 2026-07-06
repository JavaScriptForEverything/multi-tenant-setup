import type { IImage } from '@/shared/types/common.type'
import { Schema } from 'mongoose'

export const imageSchema = new Schema<IImage>({
  public_id: { 
    type: String,
    trim: true
  },
  secure_url: { 
    type: String,
    trim: true
  }
}, { _id: false })
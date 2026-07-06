// src/docs/swagger.config.ts
import swaggerJSDoc from 'swagger-jsdoc';
import { SwaggerDefinition } from 'swagger-jsdoc';
import { config } from '@/config'


const swaggerDefinition: SwaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'CashBuddy API',
    version: '1.0.0',
    description: 'API documentation for your Express TypeScript application',
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Development server',
    },
    {
      url: 'https://your-api.com',
      description: 'Production server',
    },
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: [
    './src/docs/components/**/*.yaml',
    './src/docs/paths/**/*.yaml',
  ],
};

export const swaggerSpec = swaggerJSDoc(options);
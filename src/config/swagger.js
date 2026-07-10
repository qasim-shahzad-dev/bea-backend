import swaggerJsdoc from 'swagger-jsdoc';
import env from './env.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Bea API Documentation',
      version: '1.0.0',
      description: 'API documentation for the Bea Waitlist & Competition Platform.',
    },
    servers: [
      {
        url: `http://localhost:${env.port}/api`,
        description: 'Local development server',
      },
      {
        url: 'https://bea-backend-production-b4e3.up.railway.app/api',
        description: 'Production API server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // Paths to files containing OpenAPI definitions
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);

/**
 * Express Type Extensions
 * Augments Express.Request interface to include custom properties
 */

declare global {
  namespace Express {
    interface Request {
      /**
       * User information attached by validateToken middleware
       * Only present on protected routes after successful authentication
       */
      user?: {
        id: string;
        email: string;
      };
    }
  }
}

export {};

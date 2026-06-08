import swaggerUi from 'swagger-ui-express';
import { Router } from 'express';

const spec = {
  openapi: '3.0.0',
  info: {
    title: 'User Management API',
    version: '1.0.0',
    description:
      'REST API for the cmdsSimpleUserManagement application.\n\n' +
      '**Authentication:** session cookie (`sid`). Log in via `POST /login` first, ' +
      'then all subsequent requests carry the cookie automatically.\n\n' +
      '**Roles:** `admin` — full access. Regular user — read-only access to `/users`.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Development server' }],
  tags: [
    { name: 'Auth',  description: 'Login / logout / dashboard' },
    { name: 'Users', description: 'User CRUD and management' },
  ],

  // ── Reusable components ───────────────────────────────────────────────────
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'sid',
        description: 'Session cookie obtained from `POST /login`.',
      },
    },
    schemas: {
      User: {
        type: 'object',
        description: 'User object returned by the API (password is never included).',
        properties: {
          id:         { type: 'integer', example: 1 },
          username:   { type: 'string',  example: 'john_doe' },
          email:      { type: 'string',  nullable: true, example: 'john@example.com' },
          first_name: { type: 'string',  nullable: true, example: 'John' },
          last_name:  { type: 'string',  nullable: true, example: 'Doe' },
          is_admin:   { type: 'integer', enum: [0, 1], example: 0 },
          is_active:  { type: 'integer', enum: [0, 1], example: 1 },
          created_at: { type: 'string',  format: 'date-time' },
          updated_at: { type: 'string',  format: 'date-time' },
        },
        required: ['id', 'username', 'is_admin', 'is_active', 'created_at', 'updated_at'],
      },

      CreateUserInput: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username:   { type: 'string', minLength: 3, maxLength: 30, pattern: '^[a-zA-Z0-9_]+$', example: 'john_doe' },
          password:   { type: 'string', minLength: 6, example: 'Secret123!' },
          email:      { type: 'string', format: 'email', example: 'john@example.com' },
          first_name: { type: 'string', maxLength: 50, example: 'John' },
          last_name:  { type: 'string', maxLength: 50, example: 'Doe' },
          is_admin:   { type: 'integer', enum: [0, 1], default: 0 },
          is_active:  { type: 'integer', enum: [0, 1], default: 1 },
        },
      },

      UpdateUserInput: {
        type: 'object',
        description: 'All fields are optional. Only provided fields are updated.',
        properties: {
          username:   { type: 'string', minLength: 3, maxLength: 30, pattern: '^[a-zA-Z0-9_]+$' },
          password:   { type: 'string', minLength: 6 },
          email:      { type: 'string', format: 'email', nullable: true },
          first_name: { type: 'string', maxLength: 50, nullable: true },
          last_name:  { type: 'string', maxLength: 50, nullable: true },
          is_admin:   { type: 'integer', enum: [0, 1] },
          is_active:  { type: 'integer', enum: [0, 1] },
        },
      },

      Error: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Invalid credentials' },
        },
        required: ['error'],
      },
    },

    responses: {
      Unauthorized: {
        description: 'Not authenticated — no valid session cookie.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Forbidden: {
        description: 'Authenticated but not an admin.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      NotFound: {
        description: 'Resource not found.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      BadRequest: {
        description: 'Validation error.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },

  security: [{ sessionCookie: [] }],

  // ── Paths ─────────────────────────────────────────────────────────────────
  paths: {

    // ── Auth ─────────────────────────────────────────────────────────────────

    '/login': {
      get: {
        tags: ['Auth'],
        summary: 'Show login page',
        description: 'Returns the HTML login form. Redirects to `/dashboard` if already logged in.',
        security: [],
        responses: {
          200: { description: 'Login page HTML.' },
          302: { description: 'Already authenticated — redirect to `/dashboard`.' },
        },
      },
      post: {
        tags: ['Auth'],
        summary: 'Log in',
        description:
          'Accepts credentials as **form-encoded** or **JSON**. ' +
          'On success sets a `sid` session cookie and redirects to `/dashboard`. ' +
          'Rate-limited: 10 attempts per IP per 15 minutes.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/x-www-form-urlencoded': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'admin_usr' },
                  password: { type: 'string', example: 'Admin123!' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'admin_usr' },
                  password: { type: 'string', example: 'Admin123!' },
                },
              },
            },
          },
        },
        responses: {
          302: {
            description: 'Login successful — redirect to `/dashboard`. Sets `sid` cookie.',
            headers: {
              Location:  { schema: { type: 'string', example: '/dashboard' } },
              'Set-Cookie': { schema: { type: 'string', example: 'sid=...; HttpOnly; SameSite=Lax' } },
            },
          },
          401: {
            description: 'Invalid credentials or inactive account.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          429: {
            description: 'Too many login attempts.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },

    '/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Log out',
        description: 'Destroys the current session and clears the `sid` cookie.',
        responses: {
          302: { description: 'Session destroyed — redirect to `/login`.' },
        },
      },
    },

    '/dashboard': {
      get: {
        tags: ['Auth'],
        summary: 'Dashboard page',
        description: 'Returns the dashboard HTML with the logged-in user\'s data embedded.',
        responses: {
          200: { description: 'Dashboard HTML.' },
          302: { description: 'Not authenticated — redirect to `/login`.' },
        },
      },
    },

    // ── Users ─────────────────────────────────────────────────────────────────

    '/users': {
      get: {
        tags: ['Users'],
        summary: 'List users',
        description: 'Returns all users. Optionally filter by `search` query (matches username, email, first_name, last_name). Requires authentication.',
        parameters: [
          {
            name: 'search',
            in: 'query',
            description: 'Case-insensitive substring search across username, email, first_name, last_name.',
            required: false,
            schema: { type: 'string', example: 'john' },
          },
        ],
        responses: {
          200: {
            description: 'Array of users.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/User' } },
              },
            },
          },
          302: { description: 'Not authenticated — redirect to `/login`.' },
        },
      },
      post: {
        tags: ['Users'],
        summary: 'Create user',
        description: 'Creates a new user. **Admin only.** Password is stored as a bcrypt hash.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CreateUserInput' } },
          },
        },
        responses: {
          201: {
            description: 'User created.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          302: { description: 'Not authenticated — redirect to `/login`.' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },

    '/users/{id}': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Numeric user ID.',
          schema: { type: 'integer', example: 1 },
        },
      ],
      get: {
        tags: ['Users'],
        summary: 'Get user by ID',
        description: 'Returns a single user. Requires authentication.',
        responses: {
          200: {
            description: 'User found.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
          302: { description: 'Not authenticated — redirect to `/login`.' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Users'],
        summary: 'Update user',
        description: 'Updates one or more fields on a user. All body fields are optional. **Admin only.**',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/UpdateUserInput' } },
          },
        },
        responses: {
          200: {
            description: 'Updated user.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          302: { description: 'Not authenticated — redirect to `/login`.' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Delete user',
        description: 'Permanently deletes a user. Cannot delete your own account. **Admin only.**',
        responses: {
          204: { description: 'User deleted.' },
          302: { description: 'Not authenticated — redirect to `/login`.' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },

    '/users/{id}/toggle-active': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Numeric user ID.',
          schema: { type: 'integer', example: 2 },
        },
      ],
      patch: {
        tags: ['Users'],
        summary: 'Toggle active status',
        description:
          'Flips `is_active` between `0` and `1`. ' +
          'Inactive users cannot log in. Cannot toggle your own account. **Admin only.**',
        responses: {
          200: {
            description: 'Updated user with new `is_active` value.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
          302: { description: 'Not authenticated — redirect to `/login`.' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
  },
};

export function createSwaggerRouter(): Router {
  const router = Router();
  router.use('/', swaggerUi.serve);
  router.get('/', swaggerUi.setup(spec, {
    customSiteTitle: 'User Management API Docs',
    swaggerOptions: { persistAuthorization: true },
  }));
  return router;
}

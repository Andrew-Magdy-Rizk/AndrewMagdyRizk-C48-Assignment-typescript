import express, { type RequestHandler } from "express";
import multer from "multer";
import { z } from "zod";
import { AuthService } from "./features/auth/auth.service.js";
import { UserModel } from "./features/users/user.model.js";
import { AttachmentService } from "./features/attachments/attachment.service.js";
import { NotebookService } from "./features/notebooks/notebook.service.js";
import { authenticate, adminOnly } from "./shared/middleware/auth.js";
import { errorMiddleware } from "./shared/middleware/error.js";
import { RedisNotebookCache } from "./shared/storage/notebook-cache.js";
import type { RedisClientType } from "redis";
const parse =
  (schema: z.ZodTypeAny, source: "body" | "params"): RequestHandler =>
  (req, _res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (e) {
      next(e);
    }
  };
const id = z.coerce.number().int().positive();
const paramsBook = z.object({ bookId: id });
const paramsNote = paramsBook.extend({ noteId: id });
export function createApp(redis?: RedisClientType) {
  const app = express();
  const auth = new AuthService();
  const books = new NotebookService(new RedisNotebookCache(redis));
  const attachments = new AttachmentService();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });
  app.use(express.json({ limit: "64kb" }));
  app.post(
    "/api/v1/auth/register",
    parse(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(8),
        phone: z.string().min(1),
        age: z.number().int().min(18).max(60),
      }),
      "body",
    ),
    async (req, res, next) => {
      try {
        const user = await auth.register(req.body);
        res.status(201).json({ user: user.toPublic() });
      } catch (e) {
        next(e);
      }
    },
  );
  app.post(
    "/api/v1/auth/login",
    parse(
      z.object({ email: z.string().email(), password: z.string().min(1) }),
      "body",
    ),
    async (req, res, next) => {
      try {
        res.json(await auth.login(req.body.email, req.body.password));
      } catch (e) {
        next(e);
      }
    },
  );
  app.post(
    "/api/v1/auth/refresh",
    parse(z.object({ refreshToken: z.string().min(1) }), "body"),
    async (req, res, next) => {
      try {
        res.json(await auth.refresh(req.body.refreshToken));
      } catch (e) {
        next(e);
      }
    },
  );
  app.post(
    "/api/v1/auth/logout",
    parse(z.object({ refreshToken: z.string().min(1) }), "body"),
    async (req, res, next) => {
      try {
        await auth.logout(req.body.refreshToken);
        res.sendStatus(204);
      } catch (e) {
        next(e);
      }
    },
  );
  app.get("/api/v1/users/me", authenticate, async (req, res, next) => {
    try {
      const doc = await UserModel.findOne({ id: req.actor!.id }).lean();
      if (!doc) return res.sendStatus(404);
      res.json({
        user: {
          id: doc.id,
          name: doc.name,
          email: doc.email,
          phone: doc.phone,
          age: doc.age,
          role: doc.role,
        },
      });
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/v1/notebooks",
    authenticate,
    parse(z.object({ name: z.string().min(1).max(100) }), "body"),
    async (req, res, next) => {
      try {
        res
          .status(201)
          .json({ notebook: await books.create(req.actor!.id, req.body.name) });
      } catch (e) {
        next(e);
      }
    },
  );
  app.get("/api/v1/notebooks", authenticate, async (req, res, next) => {
    try {
      res.json({ notebooks: await books.list(req.actor!.id) });
    } catch (e) {
      next(e);
    }
  });
  app.get(
    "/api/v1/notebooks/:bookId",
    authenticate,
    parse(paramsBook, "params"),
    async (req, res, next) => {
      try {
        res.json({
          notebook: await books.get(req.params.bookId, req.actor!.id),
        });
      } catch (e) {
        next(e);
      }
    },
  );
  app.patch(
    "/api/v1/notebooks/:bookId",
    authenticate,
    parse(paramsBook, "params"),
    parse(z.object({ name: z.string().min(1).max(100) }), "body"),
    async (req, res, next) => {
      try {
        res.json({
          notebook: await books.rename(
            req.params.bookId,
            req.actor!.id,
            req.body.name,
          ),
        });
      } catch (e) {
        next(e);
      }
    },
  );
  app.delete(
    "/api/v1/notebooks/:bookId",
    authenticate,
    parse(paramsBook, "params"),
    async (req, res, next) => {
      try {
        await books.delete(req.params.bookId, req.actor!.id);
        res.sendStatus(204);
      } catch (e) {
        next(e);
      }
    },
  );
  app.post(
    "/api/v1/notebooks/:bookId/notes",
    authenticate,
    parse(paramsBook, "params"),
    parse(
      z.object({
        title: z.string().min(1).max(120),
        content: z.string().max(10000),
      }),
      "body",
    ),
    async (req, res, next) => {
      try {
        res
          .status(201)
          .json({
            note: await books.addNote(
              req.params.bookId,
              req.actor!.id,
              req.body.title,
              req.body.content,
            ),
          });
      } catch (e) {
        next(e);
      }
    },
  );
  app.get(
    "/api/v1/notebooks/:bookId/notes",
    authenticate,
    parse(paramsBook, "params"),
    async (req, res, next) => {
      try {
        const book = await books.get(req.params.bookId, req.actor!.id);
        res.json({
          notes: book
            .getNotes()
            .map((n) => ({ id: n.id, title: n.title, preview: n.preview() })),
        });
      } catch (e) {
        next(e);
      }
    },
  );
  const edit = async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
    admin = false,
  ) => {
    try {
      res.json({
        note: await books.updateNote(
          Number(req.params.bookId),
          Number(req.params.noteId),
          req.actor!.id,
          req.body,
          admin,
        ),
      });
    } catch (e) {
      next(e);
    }
  };
  const patchNote = z
    .object({
      title: z.string().min(1).max(120).optional(),
      content: z.string().max(10000).optional(),
    })
    .refine((v) => Object.keys(v).length > 0, "Empty patch is not allowed");
  app.get(
    "/api/v1/notebooks/:bookId/notes/:noteId",
    authenticate,
    parse(paramsNote, "params"),
    async (req, res, next) => {
      try {
        const n = (await books.get(req.params.bookId, req.actor!.id)).getNote(
          req.params.noteId,
        );
        if (!n) return res.sendStatus(404);
        res.json({ note: n });
      } catch (e) {
        next(e);
      }
    },
  );
  app.patch(
    "/api/v1/notebooks/:bookId/notes/:noteId",
    authenticate,
    parse(paramsNote, "params"),
    parse(patchNote, "body"),
    (req, res, next) => edit(req, res, next),
  );
  app.delete(
    "/api/v1/notebooks/:bookId/notes/:noteId",
    authenticate,
    parse(paramsNote, "params"),
    async (req, res, next) => {
      try {
        await books.removeNote(
          req.params.bookId,
          req.params.noteId,
          req.actor!.id,
        );
        res.sendStatus(204);
      } catch (e) {
        next(e);
      }
    },
  );
  app.post(
    "/api/v1/notebooks/:bookId/notes/:noteId/attachment",
    authenticate,
    parse(paramsNote, "params"),
    async (req, res, next) => {
      try {
        await books.get(req.params.bookId, req.actor!.id);
        next();
      } catch (e) {
        next(e);
      }
    },
    upload.single("file"),
    async (req, res, next) => {
      try {
        if (!req.file) throw new Error("file required");
        await attachments.upload(
          req.params.bookId,
          req.params.noteId,
          req.file,
        );
        res.sendStatus(201);
      } catch (e) {
        next(e);
      }
    },
  );
  app.delete(
    "/api/v1/notebooks/:bookId/notes/:noteId/attachment",
    authenticate,
    parse(paramsNote, "params"),
    async (req, res, next) => {
      try {
        await books.get(req.params.bookId, req.actor!.id);
        await attachments.remove(
          Number(req.params.bookId),
          Number(req.params.noteId),
        );
        res.sendStatus(204);
      } catch (e) {
        next(e);
      }
    },
  );
  app.patch(
    "/api/v1/admin/notebooks/:bookId/notes/:noteId",
    authenticate,
    adminOnly,
    parse(paramsNote, "params"),
    parse(patchNote, "body"),
    (req, res, next) => edit(req, res, next, true),
  );
  app.delete(
    "/api/v1/admin/notebooks/:bookId/notes/:noteId",
    authenticate,
    adminOnly,
    parse(paramsNote, "params"),
    async (req, res, next) => {
      try {
        await books.removeNote(
          req.params.bookId,
          req.params.noteId,
          req.actor!.id,
          true,
        );
        res.sendStatus(204);
      } catch (e) {
        next(e);
      }
    },
  );
  app.use(errorMiddleware);
  return app;
}

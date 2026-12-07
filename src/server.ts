import mongoose from "mongoose";
import { createClient } from "redis";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
await mongoose.connect(env.MONGODB_URI);
const redis = env.REDIS_URL ? createClient({ url: env.REDIS_URL }) : undefined;
if (redis) await redis.connect().catch(() => undefined);
createApp(redis as never).listen(env.PORT, () =>
  console.log(`Notes API listening on :${env.PORT}`),
);

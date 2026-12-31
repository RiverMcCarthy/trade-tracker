import { buildApp } from "./app.ts";

const app = buildApp({ logger: true });

await app.listen({ port: 3000 });
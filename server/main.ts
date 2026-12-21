import { build } from "./api";
const app = await build();
await app.listen({ host: "0.0.0.0", port: 3000 });

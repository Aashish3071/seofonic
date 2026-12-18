import { createWorker } from "./cloudRun";
createWorker().listen(Number(process.env.PORT ?? 8080), "0.0.0.0");

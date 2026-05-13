import * as fs from "fs";
import * as path from "path";
import { swaggerSpec } from "../src/config/swagger";

const outputPath = path.resolve(__dirname, "../openapi.json");
fs.writeFileSync(outputPath, JSON.stringify(swaggerSpec, null, 2), "utf-8");
console.log(`OpenAPI spec exported → openapi.json`);

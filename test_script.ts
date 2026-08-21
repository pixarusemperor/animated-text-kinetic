import { generateScript } from "./src/services/scriptGenerator";

async function main() {
  const spec = await generateScript("L'intelligence artificielle en éducation");
  console.log(JSON.stringify(spec, null, 2));
}

main().catch(console.error);

import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
export default defineConfig(({ mode }) => {
  const teacher = mode === "teacher";
  function dataset(k) {
    if (k === "sessions" || k === "internal")
      return teacher
        ? readFileSync(k + ".json", "utf8").replace(/^\uFEFF/, "")
        : "[]";
    const data = JSON.parse(readFileSync("materials/" + k + ".json", "utf8"));
    if (k === "atlas")
      for (const p of data) {
        if (!/^P\d{2}$/.test(p.id)) throw Error("Unknown specimen");
        p.image =
          "data:image/jpeg;base64," +
          readFileSync("materials/" + p.id + ".jpg").toString("base64");
      }
    return JSON.stringify(data);
  }
  return {
    base: "./",
    plugins: [
      viteSingleFile(),
      {
        name: "offline-data",
        resolveId(id) {
          if (id === "lab-data") return "\0lab-data";
        },
        load(id) {
          if (id === "\0lab-data")
            return ["sessions", "lessons", "atlas", "internal", "models"]
              .map((k) => "export const " + k + "=" + dataset(k) + ";")
              .join("\n");
        },
      },
    ],
    define: { TEACHER: JSON.stringify(teacher) },
    build: { outDir: "dist/" + mode },
  };
});

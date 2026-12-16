#!/usr/bin/env node
import process from "node:process";
import { enrollHostBot, getHostApiBaseUrl, saveHostCredential } from "../src/lib/host/client.js";

function readHidden(prompt) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Ejecuta este comando en una terminal interactiva de Termux para ocultar el código mientras lo escribes.");
  }
  return new Promise((resolve, reject) => {
    let value = "";
    process.stdout.write(prompt);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    const finish = (error) => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") return finish(new Error("Operación cancelada."));
        if (character === "\r" || character === "\n") return finish();
        if (character === "\u007f" || character === "\b") value = value.slice(0, -1);
        else if (character >= " " && character <= "~" && value.length < 128) value += character;
      }
    };
    input.on("data", onData);
  });
}

async function main() {
  const baseUrl = getHostApiBaseUrl();
  const enrollmentToken = (await readHidden("Código temporal de Miku Host (entrada oculta): ")).trim();
  if (enrollmentToken.length < 12 || enrollmentToken.length > 128) {
    throw new Error("El código de enrolamiento tiene un formato inválido.");
  }
  const enrolled = await enrollHostBot(enrollmentToken, { baseUrl });
  const credentialPath = saveHostCredential({
    baseUrl,
    credentialToken: enrolled.credentialToken,
    credentialId: enrolled.credentialId,
    expiresAt: enrolled.expiresAt,
  });
  process.stdout.write(`Ai-miku quedó enrolado con Miku Host. Credencial local: ${credentialPath}\n`);
  process.stdout.write("El token no se muestra ni se guarda en el repositorio. Revoca la credencial desde el panel Owner si pierdes este Termux.\n");
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : "No se pudo completar el enrolamiento.";
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});

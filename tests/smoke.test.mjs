// Pruebas rápidas sin dependencias: npm test  (o: node --test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

function loadConfig() {
  const sandbox = { window: {} };
  vm.runInNewContext(read("config.js"), sandbox);
  return sandbox.window.LNV_CONFIG;
}

test("config.js define LNV_CONFIG con los campos esperados", () => {
  const cfg = loadConfig();
  assert.ok(cfg, "LNV_CONFIG no existe");
  for (const k of ["paper", "ink", "muted", "highlight", "accent"]) {
    assert.match(cfg.palette?.[k] ?? "", /^#[0-9a-f]{6}$/i, `palette.${k} debe ser un color hex`);
  }
  for (const key of ["songs", "levels", "stamps"]) {
    assert.ok(Array.isArray(cfg[key]) && cfg[key].length > 0, `${key} vacío`);
    for (const v of cfg[key]) assert.equal(typeof v, "string");
  }
  assert.equal(typeof cfg.qrUrl, "string");
  assert.equal(typeof cfg.footer, "string");
});

test("el tracklist tiene las 14 canciones en orden", () => {
  const { songs } = loadConfig();
  assert.equal(songs.length, 14);
  assert.equal(songs[0], "La Nueva Violencia");
  assert.equal(songs[13], "Amigos");
});

test("maxConcerts es un entero positivo", () => {
  const { maxConcerts } = loadConfig();
  assert.ok(Number.isInteger(maxConcerts) && maxConcerts > 0);
});

test("los sellos caben en el diseño (máx. 24 caracteres)", () => {
  for (const s of loadConfig().stamps) assert.ok(s.length <= 24, `sello largo: ${s}`);
});

test("la librería de QR genera un código para una URL de GitHub Pages", () => {
  const sandbox = {};
  vm.runInNewContext(read("vendor/qrcode.js"), sandbox);
  const qr = sandbox.qrcode(0, "M");
  qr.addData("https://usuario.github.io/credencial-lnv/");
  qr.make();
  assert.ok(qr.getModuleCount() >= 21);
});

test("app.js no tiene errores de sintaxis", () => {
  assert.doesNotThrow(() => new vm.Script(read("app.js"), { filename: "app.js" }));
});

test("index.html carga los scripts en el orden correcto", () => {
  const html = read("index.html");
  const order = ["vendor/qrcode.js", "config.js", "app.js"].map((s) => html.indexOf(`src="${s}"`));
  assert.ok(order.every((i) => i > 0), "falta algún <script>");
  assert.deepEqual([...order].sort((a, b) => a - b), order, "orden de scripts incorrecto");
});

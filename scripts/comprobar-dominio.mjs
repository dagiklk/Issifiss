// Dice qué falta para usar el dominio propio. Solo consulta, no cambia nada.
//   npm run dominio            (o: npm run dominio -- otrodominio.com)
import { Resolver } from "node:dns/promises";

const dominio = process.argv[2] ?? "issifiss.com";
const dns = new Resolver();
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const buscar = (nombre, tipo) => dns.resolve(nombre, tipo).catch(() => []);
const texto = async (nombre) => (await buscar(nombre, "TXT")).map((t) => t.join(""));
const pedir = (url) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000) }).catch(() => null);

let faltan = 0;
function linea(bien, titulo, ayuda) {
  if (!bien) faltan++;
  console.log(`${bien ? "✓" : "✗"} ${titulo}${bien ? "" : ` → ${ayuda}`}`);
}

const ficha = await fetch(`https://rdap.verisign.com/com/v1/domain/${dominio}`, { signal: AbortSignal.timeout(10_000) })
  .then((r) => r.json())
  .catch(() => null);
if (ficha) linea(!ficha.status?.includes("client hold"), "Dominio activo", 'está suspendido ("client hold"): el titular debe verificar su email');
else console.log("? No se ha podido consultar el registro del dominio");

linea((await buscar(dominio, "A")).length > 0, `Registro A de ${dominio}`, "copiar el que indica Vercel");
linea((await buscar(`www.${dominio}`, "CNAME")).length > 0, `Registro CNAME de www.${dominio}`, "copiar el que indica Vercel");

const web = await pedir(`https://${dominio}/`);
linea(web?.ok && (await web.text()).includes("issifiss"), "La web responde con HTTPS", "revisar el dominio en Vercel");
const mapa = await pedir(`https://${dominio}/robots.txt`);
linea(mapa?.ok && (await mapa.text()).includes(`https://${dominio}/`), "La web usa su nueva dirección", "definir VITE_SITE_URL en Vercel y volver a desplegar");

linea((await texto(`resend._domainkey.${dominio}`)).some((t) => t.includes("p=")), "Correo: firma (DKIM)", "copiar el TXT de Resend");
linea((await texto(`send.${dominio}`)).some((t) => t.startsWith("v=spf1")), "Correo: remitente (SPF)", "copiar el TXT de Resend");
linea((await buscar(`send.${dominio}`, "MX")).length > 0, "Correo: devoluciones (MX)", "copiar el MX de Resend");
linea((await texto(`_dmarc.${dominio}`)).some((t) => t.startsWith("v=DMARC1")), "Correo: DMARC", 'añadir TXT _dmarc "v=DMARC1; p=none;"');

console.log(faltan ? `\nFaltan ${faltan}. Pasos en docs/PONER_EN_MARCHA_EL_DOMINIO.md` : "\nTodo listo: ya se puede poner CORREO_ACTIVO=si (ver docs/PONER_EN_MARCHA_EL_DOMINIO.md)");
process.exitCode = faltan ? 1 : 0;

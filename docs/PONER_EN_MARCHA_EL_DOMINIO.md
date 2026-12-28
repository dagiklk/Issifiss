# Poner en marcha el dominio

Todo lo que depende del dominio está programado y **apagado**. Este es el orden para
encenderlo. En cualquier momento, `npm run dominio` dice qué falta (solo consulta).

## 1. Que el dominio funcione

- Si sale "client hold", el titular debe verificar su email con el registrador
  (DonDominio/SCIP). Hasta entonces, ningún cambio de DNS tiene efecto.
- **No hay que cambiar los nameservers**: basta con añadir registros en el panel DNS.

## 2. La web (Vercel)

1. Vercel → proyecto → Settings → Domains → añadir `issifiss.com` y `www.issifiss.com`
   (`www` redirige al principal).
2. Copiar en el panel del dominio los registros que indique Vercel: uno `A` para el
   dominio y uno `CNAME` para `www`. Borrar los `A`/`AAAA` antiguos del aparcamiento.
3. Con el candado HTTPS funcionando: variable `VITE_SITE_URL=https://issifiss.com`
   (Production), volver a desplegar y hacer que `issifiss.vercel.app` redirija al dominio.

## 3. El correo (Resend)

1. Resend → Domains → añadir `issifiss.com` (región Irlanda) y copiar sus registros
   `TXT` y `MX` en el panel del dominio. Van en `send` y `resend._domainkey`, así que no
   afectan a un buzón normal del dominio.
2. Añadir también `TXT` en `_dmarc` con `v=DMARC1; p=none;`.
3. Esperar a que ponga "Verified".

## 4. Supabase

En Edge Functions → Secrets:

| Nombre | Valor |
| --- | --- |
| `SITE_URL` | `https://issifiss.com` |
| `RESEND_FROM` | `issifiss <citas@issifiss.com>` |
| `EMAIL_FISIO` | el email donde Isaac quiere los avisos |
| `CORREO_ACTIVO` | `si` — **el último, tras probar que llegan los correos** |

En Authentication:

1. SMTP propio: `smtp.resend.com`, puerto 465, usuario `resend`, contraseña = una clave
   de Resend solo para esto, remitente `citas@issifiss.com`.
2. URL Configuration: Site URL `https://issifiss.com` y añadir a Redirect URLs
   `https://issifiss.com/cuenta/restablecer`.
3. Plantilla "Reset password": pegar `supabase/templates/recovery.html`.
4. Activar "Confirm email".

## 5. Qué cambia con `CORREO_ACTIVO=si`

- Para reservar hay que escribir un código de 6 cifras enviado al email. Hasta entonces no
  existe la cita y **a Isaac no le llega nada**. La hora queda guardada 10 minutos.
- Si la persona puso contraseña, el mismo código confirma su cuenta.
- Quien entra con una cuenta ya comprobada no necesita código.
- El email pasa a ser obligatorio en la web (quien no tenga, llama).

No hace falta volver a publicar la web: se adapta sola. **Para deshacerlo**, borrar el
secreto `CORREO_ACTIVO`.

## 6. Prueba final

`npm run dominio`, y después una reserva real de principio a fin con un email propio:
código, aviso a Isaac, confirmar desde el email y cancelar.

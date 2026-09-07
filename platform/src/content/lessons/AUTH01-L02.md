---
{
  "id": "AUTH01-L02",
  "moduleId": "AUTH01",
  "order": 2,
  "method": "legacy",
  "slug": "oauth-20-y-openid-connect-laboratorio",
  "title": "Intercambio de tokens y configuración de flujos con curl y Postman",
  "summary": "Ejecuta paso a paso el intercambio de credenciales por tokens en flujos Client Credentials y Authorization Code con curl y Postman.",
  "estimatedMinutes": 40,
  "objectives": [
    "Ejecutar el flujo Client Credentials mediante peticiones HTTP directas con curl analizando cabeceras y parámetros form-urlencoded.",
    "Generar los parámetros criptográficos code_verifier y code_challenge en la terminal para el flujo PKCE.",
    "Configurar la pestaña Authorization en Postman para automatizar el ciclo de vida de tokens OAuth 2.0 en colecciones de API."
  ],
  "prerequisites": [
    "AUTH01-L01"
  ],
  "activities": [
    {
      "id": "predict-token-endpoint",
      "kind": "predict",
      "prompt": "Envías una petición a /oauth/token con un client_secret inválido en el flujo Client Credentials. ¿Qué código HTTP devuelve el servidor y qué estructura de error JSON exige la especificación RFC 6749?",
      "hints": [
        "El servidor responde con HTTP 401 Unauthorized (o HTTP 400 si faltan parámetros).",
        "El cuerpo JSON no es libre: la especificación RFC 6749 exige {\"error\": \"invalid_client\", \"error_description\": \"...\"}.",
        "Además, la cabecera WWW-Authenticate indica el esquema de autenticación admitido."
      ]
    },
    {
      "id": "command-m2m-curl",
      "kind": "command",
      "prompt": "Escribe y analiza el comando curl para solicitar un Access Token M2M. ¿Por qué la especificación exige estrictamente el Content-Type 'application/x-www-form-urlencoded' y rechaza JSON?",
      "hints": [
        "El comando envía: curl -X POST https://auth.ejemplo.com/oauth/token -H 'Content-Type: application/x-www-form-urlencoded' -d 'grant_type=client_credentials&client_id=...&client_secret=...'.",
        "El estándar OAuth 2.0 (RFC 6749 Sección 4.4.2) se definió antes de la estandarización de payloads JSON universales para formularios web y exige form-urlencoded.",
        "Enviar application/json en el endpoint de token es una de las causas más frecuentes de errores 400 Bad Request en integraciones iniciales."
      ]
    },
    {
      "id": "postman-oidc-discovery",
      "kind": "docs",
      "prompt": "Localiza el documento de descubrimiento OIDC de cualquier proveedor (ej: https://accounts.google.com/.well-known/openid-configuration). ¿Qué dos endpoints obligatorios extrae Postman para configurar el flujo?",
      "hints": [
        "El 'authorization_endpoint': la URL a la que se redirige al usuario para autenticarse en el navegador.",
        "El 'token_endpoint': la URL donde Postman intercambia el 'code' recibido por los tokens de acceso.",
        "El 'jwks_uri': la dirección pública donde están publicadas las claves criptográficas para verificar las firmas."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "RFC 6749 — Section 4.4 Client Credentials Grant",
      "url": "https://www.rfc-editor.org/rfc/rfc6749.html#section-4.4",
      "version": "RFC 6749",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "OpenID Connect Discovery 1.0",
      "url": "https://openid.net/specs/openid-connect-discovery-1_0.html",
      "version": "1.0",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué el token endpoint exige peticiones HTTP POST y nunca GET?",
    "¿Cómo almacena Postman el access_token obtenido para que no tengas que copiarlo y pegarlo a mano en cada petición?",
    "¿Qué significa el claim 'scope' en la respuesta JSON del endpoint /oauth/token?",
    "¿Qué valor debe tener la cabecera Cache-Control en la respuesta del endpoint de token según RFC 6749?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth01"
  }
}
---

## 1. Flujo Machine-to-Machine (Client Credentials) con `curl`

El flujo más común en arquitecturas de backend y microservicios es **Client Credentials**: un servicio se autentica contra el Authorization Server para hablar con otra API protegida.

### Paso 1: Solicitar el Token
Ejecuta la petición enviando las credenciales en el cuerpo en formato `application/x-www-form-urlencoded`:

```bash
curl -i -X POST https://auth.deliverylab.dev/oauth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=order-service-worker" \
  -d "client_secret=sec_live_948fbd71029c" \
  -d "scope=orders:write shipments:create"
```

### Paso 2: Analizar la Respuesta del Servidor
El servidor responde con código `200 OK`, cabeceras de prevención de caché y el payload JSON con el token:

```http
HTTP/1.1 200 OK
Content-Type: application/json;charset=UTF-8
Cache-Control: no-store
Pragma: no-cache

{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "orders:write shipments:create"
}
```

> **Regla Crítica de Caché:** La especificación RFC 6749 exige que el endpoint de token siempre responda con `Cache-Control: no-store` para impedir que proxies intermedios o navegadores guarden el token en caché de disco.

### Paso 3: Consumir la API Protegida con el Bearer Token
Una vez obtenido el `access_token`, se inyecta en la cabecera `Authorization`:

```bash
curl -X POST https://api.deliverylab.dev/v1/shipments \
  -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{"orderId": 9812, "carrier": "Express"}'
```

---

## 2. Generación Manual de Parámetros PKCE en Terminal

En aplicaciones de frontend (SPA o móvil), jamás debes usar `client_secret`. En su lugar, el cliente genera un par criptográfico efímero:

### 1. Generar el `code_verifier` (Cadena aleatoria segura)
Un string de entre 43 y 128 caracteres con letras, números y caracteres seguros (`-`, `.`, `_`, `~`):

```bash
# Generar 64 bytes aleatorios en base64url con Node.js en 1 línea
node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))'
# Salida ejemplo: dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

### 2. Generar el `code_challenge` (Hash SHA-256 del verifier)
Se calcula el hash SHA-256 del `code_verifier` y se codifica en Base64Url:

```bash
node -e '
  const crypto = require("crypto");
  const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  console.log("code_challenge:", challenge);
'
# Salida ejemplo: E9Melhoa2OwvFrGMTJguCH5rtx64ZW_SoQKjJh0Ebv0
```

### 3. La Petición al Endpoint de Autorización
El navegador abre la URL del Authorization Server incluyendo el challenge:

```
https://auth.deliverylab.dev/authorize?
  response_type=code
  &client_id=my-frontend-spa
  &redirect_uri=https://app.deliverylab.dev/callback
  &scope=openid%20profile%20orders:read
  &state=xyzStateRandom123
  &code_challenge=E9Melhoa2OwvFrGMTJguCH5rtx64ZW_SoQKjJh0Ebv0
  &code_challenge_method=S256
```

---

## 3. OIDC Discovery: El Endpoint `/.well-known/openid-configuration`

¿Cómo sabe Postman o tu backend qué URLs usar sin tener que buscarlas en la documentación?

OpenID Connect define un estándar universal de autodescubrimiento: cualquier proveedor publica un JSON con toda su configuración en el path `/.well-known/openid-configuration`:

```bash
curl -s https://auth.deliverylab.dev/.well-known/openid-configuration | jq .
```

Estructura de respuesta canónica:
```json
{
  "issuer": "https://auth.deliverylab.dev",
  "authorization_endpoint": "https://auth.deliverylab.dev/authorize",
  "token_endpoint": "https://auth.deliverylab.dev/oauth/token",
  "jwks_uri": "https://auth.deliverylab.dev/.well-known/jwks.json",
  "response_types_supported": ["code", "token", "id_token"],
  "subject_types_supported": ["public"],
  "id_token_signing_alg_values_supported": ["RS256"]
}
```

---

## 4. Automatización de OAuth 2.0 en Postman

En lugar de copiar y pegar tokens expirados a mano cada 15 minutos:

1. Ve al nivel de la **Colección** en Postman ➔ Pestaña **Authorization**.
2. **Type:** Selecciona `OAuth 2.0`.
3. **Add auth data to:** `Request Headers`.
4. **Header Prefix:** `Bearer`.
5. **Grant Type:** `Authorization Code (With PKCE)` o `Client Credentials`.
6. Haz clic en **Get New Access Token**. Postman abrirá la ventana de login o ejecutará el POST automáticamente, guardará el token y lo inyectará en todas las peticiones de la colección que tengan `Inherit auth from parent`.

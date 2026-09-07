---
{
  "id": "AUTH01-L01",
  "moduleId": "AUTH01",
  "order": 1,
  "method": "legacy",
  "slug": "oauth-20-y-openid-connect-modelo",
  "title": "OAuth 2.0 y OpenID Connect (OIDC): el modelo",
  "summary": "Diferencia delegación de autorización de identidad federada, comprende los 4 roles de OAuth 2.0 y domina el flujo PKCE.",
  "estimatedMinutes": 35,
  "objectives": [
    "Diferenciar con precisión OAuth 2.0 (delegación de autorización / Access Token) de OpenID Connect (capa de identidad / ID Token).",
    "Identificar los 4 roles canónicos de RFC 6749: Resource Owner, Client, Authorization Server y Resource Server.",
    "Comprender la arquitectura de Authorization Code Flow con PKCE (RFC 7636) y por qué el Implicit Flow fue formalmente deprecado."
  ],
  "prerequisites": [
    "AUTH00-L03"
  ],
  "activities": [
    {
      "id": "predict-oauth-vs-oidc",
      "kind": "predict",
      "prompt": "Una aplicación web permite 'Iniciar sesión con Google'. Al terminar el flujo, el servidor recibe un 'id_token' y un 'access_token'. ¿Cuál de los dos debe leer el frontend para mostrar la foto y nombre del usuario y cuál debe enviar a su backend para consultar recursos protegidos?",
      "hints": [
        "El id_token (JWT de OpenID Connect) está destinado al Cliente (frontend/app) para saber quién es el usuario (nombre, email, foto en el claim 'picture').",
        "El access_token (opaco o JWT de OAuth 2.0) está destinado al Resource Server (API protegida) como credencial de autorización en la cabecera Bearer.",
        "Enviar el id_token a una API como credencial de autorización es un antipatrón común que confunde identidad con permisos."
      ]
    },
    {
      "id": "diagram-pkce-flow",
      "kind": "diagram",
      "prompt": "Esquematiza la secuencia de intercambio en Authorization Code Flow con PKCE entre el Navegador, el Servidor de Autorización y la API, señalando dónde se generan 'code_verifier' y 'code_challenge'.",
      "hints": [
        "1. El navegador genera un secreto aleatorio (code_verifier) y envía su hash SHA-256 (code_challenge) a /authorize.",
        "2. El usuario se autentica en el Authorization Server y es redirigido con un 'code' temporal de un solo uso.",
        "3. El navegador envía el 'code' JUNTO al 'code_verifier' original a /token; el servidor valida el hash y entrega los tokens."
      ]
    },
    {
      "id": "pkce-lab-inspect",
      "kind": "explain",
      "prompt": "Usa el simulador JwtAuthLab de arriba. Selecciona el preset '🏢 Scopes de OAuth 2.0'. ¿Qué permisos concede este token y por qué una API debe rechazar una operación DELETE /orders/123 si solo posee el scope 'orders:read'?",
      "hints": [
        "El claim 'scope' contiene una lista separada por espacios de capacidades delegadas (ej: 'read:profile orders:read').",
        "Tener un token válido de un usuario no significa tener permiso para todas las acciones.",
        "La API comprueba el scope específico antes de ejecutar: para un DELETE requeriría 'orders:write' o 'orders:delete', por lo que debe responder 403 Forbidden."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "RFC 6749 — The OAuth 2.0 Authorization Framework",
      "url": "https://www.rfc-editor.org/rfc/rfc6749.html",
      "version": "RFC 6749",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "RFC 7636 — Proof Key for Code Exchange by OAuth Public Clients (PKCE)",
      "url": "https://www.rfc-editor.org/rfc/rfc7636.html",
      "version": "RFC 7636",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "OpenID Connect Core 1.0 Specification",
      "url": "https://openid.net/specs/openid-connect-core-1_0.html",
      "version": "Core 1.0",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué nunca se debe incrustar un client_secret en una Single Page Application (React/Vue) o app móvil?",
    "¿Cuál es la diferencia entre un 'Public Client' y un 'Confidential Client' en OAuth 2.0?",
    "¿Por qué el RFC de OAuth 2.0 Security Best Current Practice prohíbe el Implicit Grant?",
    "¿Qué rol cumple el parámetro 'state' en la URL de autorización para prevenir ataques CSRF en el login?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth01"
  }
}
---

## 1. El Problema Original: ¿Por qué nació OAuth?

En los primeros años de la web, si una aplicación como *PhotoPrint* quería imprimir tus fotos guardadas en *Google Drive*, te pedía directamente tu **usuario y contraseña de Google**.

Este patrón tenía fallas catastróficas:
1. Le entregabas a una app de terceros el control total de tu cuenta de Google (incluyendo tus correos de Gmail y contactos).
2. La app de terceros guardaba tu contraseña en texto plano en su base de datos.
3. Para revocar el acceso a *PhotoPrint*, estabas obligado a cambiar la contraseña de Google, afectando a todas tus demás apps.

**OAuth 2.0 (RFC 6749)** nació para resolver esto mediante la **delegación de autorización con alcances limitados (scopes)**: tú autorizas a *PhotoPrint* a leer *únicamente* tus fotos durante 30 días, sin revelarle jamás tu contraseña.

---

## 2. Los 4 Roles de OAuth 2.0

Para entender cualquier diagrama de OAuth 2.0, memoriza estos cuatro actores:

```
+--------------------------------------------------------------------------------+
|                        LOS 4 ROLES DE OAUTH 2.0 (RFC 6749)                     |
+--------------------------------------------------------------------------------+

1. Resource Owner (El Propietario):
   El usuario humano frente a la pantalla (tú) dueño de la cuenta y los datos.

2. Client (El Cliente):
   La aplicación (web SPA, app móvil iOS/Android o servicio backend) que desea
   acceder a los datos en nombre del usuario.

3. Authorization Server (Servidor de Autorización):
   El servidor de confianza que autentica al usuario, le presenta la pantalla
   de consentimiento ("¿Aceptas compartir tus fotos?") y emite los tokens
   (ej: Auth0, Keycloak, Okta, Google Identity).

4. Resource Server (Servidor de Recursos / API):
   La API que aloja las fotos, pedidos o recursos protegidos. Acepta y valida
   el Access Token recibido en la cabecera Authorization: Bearer <token>.
```

---

## 3. OAuth 2.0 vs OpenID Connect (OIDC)

Una de las confusiones más dañinas en el desarrollo moderno es mezclar OAuth y OIDC:

$$\text{OIDC} = \text{OAuth 2.0} + \text{Capa de Identidad (ID Token)}$$

| Concepto | OAuth 2.0 | OpenID Connect (OIDC) |
| :--- | :--- | :--- |
| **Propósito** | **Autorización**: Conceder permisos limitados sobre una API. | **Autenticación**: Verificar quién es el usuario e iniciar sesión. |
| **Artefacto principal** | `access_token` (diseñado para la API / Resource Server). | `id_token` (diseñado para el frontend / Client). |
| **Formato del token** | Puede ser un JWT o un identificador opaco aleatorio. | **Siempre** es un JWT firmado con claims de usuario (`sub`, `name`, `email`). |
| **Pregunta que responde** | *“¿Qué permisos tiene este cliente sobre la API?”* | *“¿Quién es la persona que está sentada frente a la pantalla?”* |

---

## 4. Los Dos Flujos Clave en la Práctica

Dependiendo de dónde corre tu cliente, OAuth 2.0 define un flujo específico:

### 1. Authorization Code Flow con PKCE (Para Apps Públicas: SPAs y Móviles)
Las aplicaciones que corren en el navegador (React, Angular, Vue) o en un teléfono móvil son **clientes públicos**: no pueden ocultar un secreto, porque cualquier usuario puede inspeccionar el código o hacer desensamblado del binario.

Para proteger el código temporal de autorización contra atacantes locales, se usa **PKCE (Proof Key for Code Exchange - RFC 7636)**:

```
[Navegador / App]                                   [Authorization Server]
       |                                                      |
       |-- 1. Genera 'code_verifier' aleatorio                |
       |-- 2. Calcula 'code_challenge' = SHA256(verifier)     |
       |                                                      |
       |-- 3. GET /authorize?code_challenge=xyz... ---------->|
       |                                                      | (Usuario inicia sesión
       |                                                      |  y aprueba permisos)
       |<- 4. Redirección con ?code=AUTH_CODE_123 ------------|
       |                                                      |
       |-- 5. POST /token ----------------------------------->|
       |      code=AUTH_CODE_123                              | (El servidor calcula SHA256
       |      code_verifier=original_secreto                  |  y valida que coincida)
       |                                                      |
       |<- 6. Devuelve: access_token + id_token --------------|
```

> **¿Por qué fue deprecado el viejo Implicit Flow?**
> El antiguo Implicit Flow devolvía el token directamente en la URL tras el hash (`https://app.com/#access_token=...`). Esto provocaba que el token quedara grabado en el historial del navegador, cabeceras `Referer` y logs de red. **PKCE es hoy el único estándar seguro para clientes públicos.**

### 2. Client Credentials Flow (Para Backend-to-Backend / M2M)
Cuando un microservicio de Facturación necesita comunicarse con el microservicio de Envíos en Cloud Run sin intervención de ningún usuario humano, utiliza **Client Credentials**:

```bash
curl -X POST https://auth.empresa.com/oauth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=servicio-facturacion" \
  -d "client_secret=SECRETO_SEGURO_EN_SECRET_MANAGER" \
  -d "scope=envios:crear envios:cancelar"
```

El servidor responde inmediatamente con un `access_token` con el scope solicitado, permitiendo que las llamadas entre microservicios estén cifradas y firmadas sin contraseñas fijas compartidas en código.

---
{
  "id": "AUTH00-L01",
  "moduleId": "AUTH00",
  "order": 1,
  "method": "legacy",
  "slug": "fundamentos-de-autenticacion-y-jwt-modelo",
  "title": "Fundamentos de autenticación y JWT: el modelo",
  "summary": "Distingue autenticación de autorización, sesiones con cookies vs tokens stateless y comprende la anatomía criptográfica de un JWT.",
  "estimatedMinutes": 25,
  "objectives": [
    "Diferenciar de forma inequívoca Autenticación (AuthN - quién eres) de Autorización (AuthZ - qué puedes hacer).",
    "Comparar el modelo de sesiones en base de datos vs tokens stateless portables (Bearer tokens).",
    "Analizar la anatomía de un JWT (Header, Payload, Signature) y el rol de la firma criptográfica HMAC-SHA256."
  ],
  "prerequisites": [],
  "activities": [
    {
      "id": "authn-vs-authz",
      "kind": "predict",
      "prompt": "Un usuario ingresa su correo y contraseña correctamente, pero al intentar borrar la base de datos recibe un error 403 Forbidden. ¿En qué paso ocurrió el éxito (AuthN) y en cuál el bloqueo (AuthZ)?",
      "hints": [
        "AuthN (Autenticación): Verificar la identidad del usuario. El login fue exitoso (el servidor sabe que es Juan Pérez).",
        "AuthZ (Autorización): Comprobar si esa identidad tiene el permiso o rol necesario. Como Juan es 'editor' y no 'admin', se le bloquea con 403 Forbidden.",
        "Si la contraseña hubiera estado mal, el fallo sería 401 Unauthorized (falló AuthN)."
      ]
    },
    {
      "id": "jwt-anatomy-exp",
      "kind": "diagram",
      "prompt": "Explica por qué es un grave error de seguridad guardar información sensible (como contraseñas, números de tarjeta o datos médicos) dentro del Payload de un JWT.",
      "hints": [
        "Un JWT está codificado en Base64Url, NO cifrado.",
        "Cualquiera con acceso al token (en las DevTools del navegador, en un log o en la red) puede decodificar el payload en 1 milisegundo.",
        "La firma garantiza integridad (que nadie lo modificó), pero no privacidad (confidencialidad)."
      ]
    },
    {
      "id": "jwt-lab-sim",
      "kind": "explain",
      "prompt": "Utiliza el simulador JwtAuthLab de arriba. Prueba el preset '⚠️ Ataque: Alterar a \"admin\"'. ¿Qué le ocurrió a la firma y por qué el servidor rechazará ese token?",
      "hints": [
        "El atacante cambió el claim 'role: developer' a 'role: admin' en el payload.",
        "Como el atacante no conoce la clave secreta del servidor, no puede recalcular la firma HMAC correcta.",
        "Al recibir la petición, el servidor recalcula la firma y, al notar la diferencia, rechaza el token con 401 Unauthorized."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "RFC 7519 — JSON Web Token (JWT) IETF",
      "url": "https://www.rfc-editor.org/rfc/rfc7519.html",
      "version": "RFC 7519",
      "kind": "specification",
      "lastVerified": "2026-08-23"
    },
    {
      "label": "jwt.io — Introduction to JSON Web Tokens",
      "url": "https://jwt.io/introduction",
      "version": "latest",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué es el algoritmo HS256 (HMAC-SHA256) y qué ventaja tiene RS256 (clave pública / privada)?",
    "¿Qué son los claims estándar de JWT: sub, iss, exp, iat?",
    "¿Por qué revocar un token JWT antes de su fecha de expiración es un desafío en arquitecturas distribuidas?",
    "¿Por qué un token JWT está codificado en Base64Url y no cifrado, permitiendo que cualquiera lea su payload?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth00"
  }
}
---

## 1. El Fundamento: AuthN vs AuthZ

En cualquier sistema de software existen dos conceptos que nunca debes confundir:

* **Autenticación (AuthN - *Authentication*):** Responde a la pregunta **"¿Quién eres?"**. Es el acto de verificar que el usuario es quien dice ser (mediante usuario/contraseña, biometría o un código SMS). Si falla, devuelves **`401 Unauthorized`**.
* **Autorización (AuthZ - *Authorization*):** Responde a la pregunta **"¿Tienes permiso para hacer esto?"**. Ocurre *después* de haberte autenticado. Verifica si tu rol tiene privilegios para acceder al recurso. Si falla, devuelves **`403 Forbidden`**.

---

## 2. Sesiones de Servidor vs Tokens Stateless

¿Cómo recuerda el servidor quién eres en cada petición HTTP si el protocolo HTTP no tiene memoria (stateless)?

```
1. Modelo Tradicional (Sesiones con Cookies):
[Navegador] ➔ Envía Cookie: JSESSIONID=abc123 ➔ [Servidor] ➔ Consulta Base de Datos / Redis
* Problema: Si tienes 10 réplicas en Cloud Run, todas deben consultar la misma base de datos
  en cada clic, creando un cuello de botella.

2. Modelo Moderno (Tokens JWT Stateless):
[Navegador / App] ➔ Envía Header: Authorization: Bearer eyJhb... ➔ [Cualquier Réplica Cloud Run]
* Solución: El token contiene la identidad del usuario y una firma criptográfica.
  Cualquier réplica puede validar el token EN MEMORIA en 0.1 milisegundos sin consultar la base de datos.
```

---

## 3. Anatomía de un JSON Web Token (JWT)

Un JWT parece una cadena de caracteres aleatoria, pero si te fijas con cuidado, siempre tiene **dos puntos (`.`)** que separan tres secciones distintas:

$$\text{Token} = \color{#f87171}\text{Header} \color{white}. \color{#c084fc}\text{Payload} \color{white}. \color{#38bdf8}\text{Signature}$$

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQ5MiIsIm5hbWUiOiJBbmEiLCJyb2xlIjoiZGV2ZWxvcGVyIiwiZXhwIjoxNzM1NjkzMjAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

### 1. El Header (Rojo)
Contiene los metadatos del token: qué algoritmo se usó para firmarlo y el tipo de token.
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

### 2. El Payload / Claims (Morado)
Contiene la información de la identidad y los permisos:
* **`sub` (Subject):** El ID único del usuario (`user_492`).
* **`iat` (Issued At):** Momento exacto en que se emitió el token (timestamp Unix).
* **`exp` (Expiration Time):** Momento en que el token deja de ser válido.
* **Claims personalizados:** `role`, `email`, `permisos`.

> ⚠️ **REGLA CRÍTICA DE SEGURIDAD:** Un JWT **NO está cifrado**. Base64Url es un formato de texto abierto. Cualquier persona que tenga el token puede leer el contenido del payload. **Nunca guardes contraseñas, secretos ni números de tarjeta de crédito en un JWT.**

### 3. La Firma Criptográfica (Azul)
Es la garantía de que nadie modificó el token. Se calcula aplicando una función hash criptográfica sobre el Header y el Payload combinados con la **clave secreta que solo el servidor conoce**:

$$\text{Signature} = \text{HMAC-SHA256}(\text{HeaderBase64} + "." + \text{PayloadBase64}, \text{SECRET\_KEY})$$

---

## 4. Por Qué es Imposible Falsificar un JWT Válido

Si un atacante intercepta su token de usuario regular y edita el payload para ponerse `"role": "admin"`:
1. El Header y el Payload cambian.
2. Como el atacante no conoce la clave `SECRET_KEY` del servidor, no puede generar la nueva firma.
3. Cuando el servidor recibe el token manipulado, recalcula la firma con su secreto y observa que no coincide.
4. El servidor rechaza la petición con **`401 Unauthorized`**.

---

## 5. Experimenta en el Laboratorio JwtAuthLab

Utiliza el simulador visual que encuentras abajo:
1. Observa cómo el token se divide en los tres colores estándar (Rojo, Morado y Celeste).
2. Modifica directamente en el editor de texto el campo `"role": "developer"` por `"role": "superadmin"`.
3. Observa cómo el indicador cambia **instantáneamente a color rojo alertando de que la firma ha sido violada**.
4. Presiona el botón **"🔑 Firmar con clave del servidor"** para ver cómo el servidor regenera la firma criptográfica legítima.

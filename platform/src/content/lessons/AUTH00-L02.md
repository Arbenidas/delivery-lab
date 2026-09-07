---
{
  "id": "AUTH00-L02",
  "moduleId": "AUTH00",
  "order": 2,
  "method": "legacy",
  "slug": "fundamentos-de-autenticacion-y-jwt-laboratorio",
  "title": "Generación, firma y ciclo de vida de tokens JWT",
  "summary": "Genera y verifica tokens JWT en código, valida claims críticos (exp, iss, aud) y diseña la rotación segura con Refresh Tokens.",
  "estimatedMinutes": 35,
  "objectives": [
    "Generar e inspeccionar un token JWT válido usando criptografía HMAC-SHA256 (simétrica) y comprender el esquema asimétrico RS256/EdDSA.",
    "Implementar la validación rigurosa de claims estándar (exp, nbf, iss, aud) para evitar ataques de repetición y suplantación.",
    "Diseñar el patrón de arquitectura de Refresh Token Rotation para revocar accesos sin perder la ventaja stateless del Access Token."
  ],
  "prerequisites": [
    "AUTH00-L01"
  ],
  "activities": [
    {
      "id": "predict-storage-security",
      "kind": "predict",
      "prompt": "Un frontend guarda el Access Token JWT en localStorage. Si la aplicación sufre una vulnerabilidad de XSS (Cross-Site Scripting), ¿qué puede hacer el atacante con ese token y cómo lo soluciona una cookie HttpOnly?",
      "hints": [
        "Cualquier script inyectado vía XSS puede leer localStorage con window.localStorage.getItem('token') y exfiltrarlo por red al servidor del atacante.",
        "Una cookie marcada como HttpOnly no es accesible desde JavaScript en el navegador, impidiendo que scripts maliciosos la roben mediante document.cookie.",
        "El flag 'Secure' asegura que solo viaje por HTTPS y 'SameSite=Strict' previene ataques CSRF."
      ]
    },
    {
      "id": "diagram-refresh-flow",
      "kind": "diagram",
      "prompt": "Explica la secuencia entre cliente, API Gateway y Base de Datos cuando un Access Token expira (error 401) y el cliente solicita un nuevo par mediante el endpoint /auth/refresh.",
      "hints": [
        "1. La petición falla con 401 Unauthorized y el cliente intercepta el error para enviar POST /auth/refresh con el Refresh Token.",
        "2. El servidor busca el Refresh Token en su base de datos/Redis para certificar que no esté revocado.",
        "3. Si es válido, emite un nuevo Access Token (15 min) y un nuevo Refresh Token (invalidando el anterior), repitiendo la petición."
      ]
    },
    {
      "id": "jwt-lab-expired",
      "kind": "explain",
      "prompt": "En el simulador JwtAuthLab de arriba, selecciona el preset '⏱️ Token Expirado'. ¿Por qué la firma criptográfica es completamente válida y matemática, pero aun así el servidor debe rechazar la petición?",
      "hints": [
        "La firma HMAC-SHA256 comprueba únicamente que nadie haya alterado el contenido del token desde que fue emitido.",
        "La validación de un JWT es un proceso de dos fases: 1) ¿Es la firma matemáticamente auténtica? 2) ¿Son los claims válidos en este instante de tiempo (exp > now)?",
        "Aunque la firma no esté alterada, si el timestamp actual del sistema supera el valor de 'exp', el token está caducado y el acceso es denegado."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "RFC 7519 — JSON Web Token (JWT) Registered Claims",
      "url": "https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1",
      "version": "RFC 7519",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "OWASP — JSON Web Token Best Practices",
      "url": "https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html",
      "version": "OWASP 2026",
      "kind": "security",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué nunca se debe compartir una clave secreta HS256 con clientes web o móviles (públicos)?",
    "¿Cuál es la diferencia entre un algoritmo de firma simétrico (HS256) y uno asimétrico (RS256 / ES256)?",
    "¿Qué es la 'Rotación de Refresh Tokens' (Refresh Token Rotation) y cómo previene que un token robado sea usado indefinidamente?",
    "¿Qué es un endpoint JWKS (JSON Web Key Set) y por qué permite a los microservicios verificar tokens sin compartir secretos?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth00"
  }
}
---

## 1. Algoritmos de Firma: Simétrico (HS256) vs Asimétrico (RS256)

Cuando un servidor emite un JWT, debe firmarlo con una clave criptográfica. Existen dos familias principales de algoritmos:

| Característica | Clave Simétrica (`HS256`) | Clave Asimétrica (`RS256` / `ES256`) |
| :--- | :--- | :--- |
| **Mecanismo** | La **misma clave secreta** se usa para firmar y para verificar. | Una **clave privada** firma el token; una **clave pública** lo verifica. |
| **Quién guarda la clave** | Solo servicios de total confianza que conozcan el secreto. | El servidor de Auth tiene la privada; cualquier API o servicio público puede tener la pública. |
| **Riesgo** | Si un microservicio se compromete y filtra el secreto, el atacante puede forjar tokens para todo el sistema. | Ningún microservicio puede falsificar tokens, ya que solo poseen la clave pública de solo-lectura. |
| **Caso de uso ideal** | Aplicaciones monolíticas sencillas o APIs internas cerradas. | Microservicios distribuidos, Single Sign-On (SSO) y proveedores OAuth 2.0 / OIDC. |

---

## 2. Los Claims Estándar (RFC 7519)

El payload de un JWT no es un objeto JSON cualquiera; la especificación oficial define **claims registrados** con significados universales:

* **`sub` (*Subject*):** El identificador único del usuario o entidad (ej: `"user_94827"`). Nunca uses nombres de usuario editables o emails que puedan cambiar.
* **`iss` (*Issuer*):** La URL o identificador de quién emitió el token (ej: `"https://auth.deliverylab.dev"`). La API receptora debe verificar que provenga de una fuente de confianza.
* **`aud` (*Audience*):** A quién va dirigido el token (ej: `"https://api.deliverylab.dev/v1"`). Si un token emitido para el servicio de Facturación se envía al servicio de Recursos Humanos, este último debe rechazarlo porque el `aud` no coincide.
* **`exp` (*Expiration Time*):** Timestamp Unix (en segundos) que marca la fecha límite de validez. Si el reloj del servidor supera este número, el token **debe ser rechazado inmediatamente**.
* **`nbf` (*Not Before*):** Timestamp Unix antes del cual el token no es válido todavía.
* **`iat` (*Issued At*):** Timestamp Unix del momento exacto en que fue creado.

```json
{
  "iss": "https://auth.deliverylab.dev",
  "sub": "usr_99812",
  "aud": "https://api.deliverylab.dev",
  "exp": 1735693200,
  "iat": 1735689600,
  "role": "engineer"
}
```

---

## 3. Implementación Práctica: Verificación en Código

Observa cómo una API valida un JWT recibido en la cabecera `Authorization: Bearer <token>`. La verificación implica dos operaciones obligatorias:

1. **Integridad criptográfica:** Recalcular el hash del `Header + "." + Payload` usando la clave y compararlo con la firma recibida.
2. **Validación semántica:** Verificar `exp > now()`, `iss === expectedIssuer` y `aud === expectedAudience`.

```typescript
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET_KEY!; // En producción debe venir de Secret Manager

export function verifyUserToken(authHeader: string | undefined) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Cabecera Authorization ausente o mal formateada');
  }

  const token = authHeader.split(' ')[1];

  try {
    // jwt.verify comprueba la firma matemática Y los claims estándar simultáneamente
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'], // NUNCA permitas algoritmos no esperados
      issuer: 'https://auth.deliverylab.dev',
      audience: 'https://api.deliverylab.dev',
      clockTolerance: 10 // Margen de 10s para pequeños desajustes de reloj NTP
    });

    return decoded; // { sub: 'usr_99812', role: 'engineer', ... }
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      throw new Error('Token expirado (HTTP 401)');
    }
    throw new Error('Firma inválida o token adulterado (HTTP 401)');
  }
}
```

---

## 4. El Ciclo de Vida: Access Tokens vs Refresh Tokens

Una pregunta frecuente es: *“Si un JWT es stateless y no consulta la base de datos, ¿cómo revocas a un usuario despedido o a un dispositivo robado?”*

La solución de la industria es el patrón de **Tokens Duales**:

```
+--------------------------------------------------------------------------------+
|                         PATRÓN DE DOBLE TOKEN                                  |
+--------------------------------------------------------------------------------+

1. Access Token (Corta Duración: 15 minutos):
   - Stateless (el backend lo valida en memoria con la clave).
   - Viaja en cada petición HTTP hacia los microservicios.
   - Si se filtra, el atacante solo tiene una ventana de 15 minutos.

2. Refresh Token (Larga Duración: 7 a 30 días):
   - Stateful (se guarda un hash o ID en la base de datos o Redis).
   - Solo se envía al endpoint /auth/refresh cuando el Access Token expira.
   - Si el usuario es despedido o hace clic en "Cerrar sesión en todos los dispositivos",
     el servidor borra el Refresh Token de la base de datos, bloqueando futuras renovaciones.
```

### Refresh Token Rotation (Rotación Automática)
Cada vez que el cliente usa un Refresh Token para obtener un nuevo Access Token, el servidor **quema y destruye el Refresh Token usado** y devuelve uno completamente nuevo. 

Si un atacante y la víctima intentan usar el mismo Refresh Token al mismo tiempo, el servidor detecta el intento de doble uso (*reuse detection*), revoca inmediatamente toda la familia de tokens y fuerza al usuario a iniciar sesión con contraseña.

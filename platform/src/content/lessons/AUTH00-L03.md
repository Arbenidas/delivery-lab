---
{
  "id": "AUTH00-L03",
  "moduleId": "AUTH00",
  "order": 3,
  "method": "legacy",
  "slug": "fundamentos-de-autenticacion-y-jwt-incidente",
  "title": "Incidente: La brecha del token vulnerable (alg: none y claves débiles)",
  "summary": "Análisis post-mortem de una escalada de privilegios a SuperAdmin mediante manipulación del algoritmo 'none' y fuerza bruta contra claves simétricas triviales.",
  "estimatedMinutes": 40,
  "objectives": [
    "Diagnosticar la vulnerabilidad crítica del algoritmo alg: 'none' donde librerías ingenuas aceptan tokens sin firma matemática.",
    "Identificar el peligro de claves secretas débiles ('secret', '123456') sujetas a ataques de diccionario offline con herramientas de GPU.",
    "Aplicar el protocolo de contención inmediata: restricción estricta de algoritmos en el Gateway, rotación de secretos y migración a claves asimétricas."
  ],
  "prerequisites": [
    "AUTH00-L02"
  ],
  "activities": [
    {
      "id": "diagnostica-incidente",
      "kind": "debug",
      "prompt": "Un atacante ejecutó un endpoint administrativo (/api/admin/purge-cache) sin conocer la clave secreta del servidor. El header de su token era {\"alg\":\"none\",\"typ\":\"JWT\"} y la firma estaba vacía. ¿Por qué el código vulnerable aceptó la petición?",
      "hints": [
        "La especificación RFC 7519 contempla tokens sin firma para casos locales (alg: 'none').",
        "Si el backend llama a jwt.verify(token, secret) sin especificar una lista blanca obligatoria de algoritmos, la librería lee el header del atacante y asume que no requiere verificar firma.",
        "Al no validar la firma, el atacante puede inyectar {\"role\": \"superadmin\"} en el payload sin que nadie lo impida."
      ]
    },
    {
      "id": "argumenta-correccion",
      "kind": "explain",
      "prompt": "Explica por qué rotar el secreto simétrico en producción invalida inmediatamente todas las sesiones activas y cómo mitigar este impacto usando soporte de clave dual (antigua y nueva).",
      "hints": [
        "Cualquier token emitido con la clave antigua fallará la verificación criptográfica con la clave nueva, deslogueando a todos los usuarios del sistema al mismo tiempo.",
        "Una estrategia de migración elegante permite verificar tokens con un array de claves [NUEVA_CLAVE, ANTIGUA_CLAVE], pero firmar los nuevos tokens únicamente con la NUEVA_CLAVE.",
        "Tras 15 minutos (el tiempo de expiración de los Access Tokens), la clave antigua puede ser destruida de forma segura sin interrumpir a los usuarios."
      ]
    },
    {
      "id": "transfiere-regla",
      "kind": "transfer",
      "prompt": "Formula una regla estricta de linter o análisis estático de código (SAST) para que ningún desarrollador pueda cometer este error en el futuro.",
      "hints": [
        "Prohibir llamadas a jwt.verify() o frameworks equivalentes si no incluyen la propiedad explícita algorithms: ['HS256'] o ['RS256'].",
        "Validar en tiempo de compilación o arranque que JWT_SECRET tenga al menos 256 bits de entropía (32 caracteres aleatorios) y no contenga palabras de diccionario.",
        "Fallar el pipeline de CI/CD si se detectan valores por defecto como 'secret' o 'changeme'."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "RFC 8725 — JSON Web Token Best Current Practices (Section 3.1)",
      "url": "https://www.rfc-editor.org/rfc/rfc8725.html#section-3.1",
      "version": "RFC 8725",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "OWASP API Security Top 10 — Broken Authentication",
      "url": "https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/",
      "version": "2023 / 2026",
      "kind": "security",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué delegar la elección del algoritmo de verificación en el Header del token es una pésima práctica?",
    "¿Qué comando de terminal genera un secreto criptográfico seguro de 256 bits?",
    "¿Por qué un ataque de fuerza bruta contra un JWT se realiza offline sin tocar los servidores de la empresa?",
    "¿Cómo implementas la rotación segura de secretos en producción con soporte de claves duales sin provocar desconexiones masivas?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth00"
  }
}
---

## 1. El Incidente: La Alerta de las 03:15 AM

A las 03:15 AM de un martes, el equipo de operaciones recibió una alerta crítica de Datadog:

```
[CRITICAL ALERT] ➔ Endpoint /api/v1/system/tenants/purge ejecutado con éxito.
Tenant ID: 88412 (Banco Metropolitano) ELIMINADO.
Usuario: attacker@external-recon.io | Rol: superadmin
```

El atacante no tenía una cuenta con privilegios en la empresa; se había registrado 10 minutos antes como usuario básico de prueba con el rol `role: "guest"`.

¿Cómo logró escalar privilegios a `superadmin` y borrar los datos de un cliente corporativo?

---

## 2. Causa Raíz 1: El Ataque del Algoritmo `"none"`

En las primeras especificaciones de JWT (RFC 7519), se permitía un modo sin firma para entornos cerrados donde la seguridad ya estaba garantizada a nivel de red. En este modo, el header declara `"alg": "none"` y el token termina con un punto sin firma:

```
eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjMiLCJyb2xlIjoic3VwZXJhZG1pbiJ9.
```

### El Código Vulnerable
En el API Gateway de la empresa, el desarrollador había implementado la verificación así:

```javascript
// CÓDIGO VULNERABLE (NO USAR EN PRODUCCIÓN)
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  // ¡GRAVE ERROR! No se especificó el parámetro algorithms
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Token inválido' });
    req.user = decoded;
    next();
  });
}
```

Al omitir `algorithms: ['HS256']`, la librería interpretaba el header del atacante (`"alg": "none"`), concluía que no había firma que verificar y devolvía el objeto decodificado como válido. **El atacante tenía acceso total a cualquier rol simplemente editando texto plano en Base64.**

---

## 3. Causa Raíz 2: Claves Secretas Triviales y Ataque Offline

Durante la investigación forense, el equipo descubrió una segunda vulnerabilidad: en el entorno de staging, el archivo `.env` tenía:

```bash
JWT_SECRET=supersecret
```

Un atacante no necesita bombardear tu API para averiguar tu clave. Como el token JWT es público y viaja en cada petición, el atacante toma el token y ejecuta un ataque de fuerza bruta offline en su propia tarjeta gráfica:

```bash
# El atacante usa hashcat con un diccionario de contraseñas comunes (RockYou)
hashcat -a 0 -m 16500 stolen_jwt.txt rockyou.txt
# En menos de 3 segundos, la GPU descubre que la clave es 'supersecret'
```

Una vez que el atacante conoce tu secreto, **puede emitir tokens válidos con el rol que desee y firmarlos legítimamente**.

---

## 4. Solución Definitiva y Prevención

Para blindar la plataforma contra ambos vectores de ataque, se aplicaron tres medidas obligatorias:

### 1. Restricción Estricta de Algoritmos
El servidor debe exigir de forma innegociable los algoritmos aprobados. Cualquier token que declare otro algoritmo es rechazado antes de ser evaluado:

```javascript
// CÓDIGO SEGURO
const decoded = jwt.verify(token, process.env.JWT_SECRET, {
  algorithms: ['HS256'], // Lista blanca estricta: solo se acepta HS256
  maxAge: '15m'          // Forzar caducidad máxima
});
```

### 2. Generación Criptográfica de Secretos
Nunca uses palabras del diccionario ni frases inventadas por humanos. Usa un generador pseudoaleatorio criptográficamente seguro (CSPRNG) con al menos 256 bits de entropía:

```bash
# Generar clave de 256 bits (32 bytes en Base64)
openssl rand -base64 32
# Salida: k8Y+mNzW4D7qPx1Fv0L9eRa2ZbU3yKj6GtQw8XsV5cA=
```

### 3. Migración a Firmas Asimétricas (RS256 / Ed25519)
En sistemas distribuidos, sustituye HS256 por RS256:
* El servicio de autenticación guarda la **clave privada** (que nunca sale del contenedor de autenticación).
* Los microservicios y APIs solo reciben la **clave pública**, lo que les permite verificar tokens pero les imposibilita falsificarlos aun si un microservicio es comprometido.

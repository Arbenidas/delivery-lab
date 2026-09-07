---
{
  "id": "AUTH02-L01",
  "moduleId": "AUTH02",
  "order": 1,
  "method": "legacy",
  "slug": "seguridad-en-apis-y-rbac-modelo",
  "title": "Seguridad en APIs, RBAC y control de acceso: el modelo",
  "summary": "Domina el control de acceso por roles (RBAC) y atributos (ABAC), scopes en Bearer tokens y la prevención de BOLA/IDOR.",
  "estimatedMinutes": 35,
  "objectives": [
    "Diferenciar autorización basada en roles (RBAC) de autorización basada en atributos y contexto (ABAC).",
    "Comprender la diferencia crítica entre autorización a nivel de función (URL) y autorización a nivel de objeto (BOLA/IDOR).",
    "Diseñar una matriz de permisos de mínimo privilegio vinculando Scopes de OAuth 2.0 con endpoints REST."
  ],
  "prerequisites": [
    "AUTH01-L03"
  ],
  "activities": [
    {
      "id": "predict-bola-vulnerability",
      "kind": "predict",
      "prompt": "Un usuario inicia sesión legítimamente con su cuenta 'user_456'. Abre las DevTools del navegador y modifica la URL de su panel de facturación de /api/invoices/456 a /api/invoices/457. El backend responde HTTP 200 con la factura de otra empresa. ¿Qué control falló si el token JWT era 100% válido y firmado?",
      "hints": [
        "El token JWT validó exitosamente la Autenticación (AuthN: quién es) y la Autorización a nivel de función (el endpoint /api/invoices/:id requiere un usuario autenticado).",
        "Falló la Autorización a nivel de objeto (BOLA - Broken Object Level Authorization): el código nunca comprobó si la factura 457 pertenecía al usuario 'user_456'.",
        "BOLA es la vulnerabilidad #1 del OWASP API Security Top 10 precisamente porque los tokens no protegen automáticamente la propiedad de los registros individuales en base de datos."
      ]
    },
    {
      "id": "diagram-rbac-matrix",
      "kind": "diagram",
      "prompt": "Construye una matriz de control de acceso para una plataforma de entregas (roles: repartidor, cliente, operador_soporte, admin) sobre las operaciones: 'crear_pedido', 'ver_pedido_propio', 'ver_cualquier_pedido', 'cancelar_pedido_propio' y 'reembolsar'.",
      "hints": [
        "Cliente: crear_pedido (SÍ), ver_pedido_propio (SÍ), ver_cualquier_pedido (NO), cancelar_pedido_propio (SÍ si está pendiente).",
        "Repartidor: ver_pedido_asignado (SÍ), actualizar_estado_entrega (SÍ).",
        "Operador / Admin: ver_cualquier_pedido (SÍ), reembolsar (SÍ con trazas de auditoría obligatorias)."
      ]
    },
    {
      "id": "rbac-lab-inspect",
      "kind": "explain",
      "prompt": "En el simulador JwtAuthLab de arriba, compara el preset '👤 Token Válido (Developer)' contra '🏢 Scopes de OAuth 2.0'. ¿Por qué un scope granular (ej: 'invoices:read') es mucho más seguro que un rol genérico (ej: 'role: user')?",
      "hints": [
        "Un rol como 'user' es amplio e impreciso; una app móvil comprometida podría usar ese rol para realizar cualquier acción que un usuario normal pueda hacer.",
        "Los scopes implementan el principio de mínimo privilegio: si la app de contabilidad solo solicitó 'invoices:read', aunque el usuario sea un superadministrador, el token solo puede leer facturas y no puede borrar bases de datos ni crear usuarios.",
        "Limita el radio de explosión en caso de filtración de credenciales."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "OWASP API Security Top 10 — API1:2023 Broken Object Level Authorization (BOLA)",
      "url": "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/",
      "version": "2023 / 2026",
      "kind": "security",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "NIST Special Publication 800-162 — Guide to Attribute Based Access Control (ABAC)",
      "url": "https://csrc.nist.gov/publications/detail/sp/800-162/final",
      "version": "SP 800-162",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué el uso de IDs numéricos secuenciales (1, 2, 3...) facilita enormemente la explotación de vulnerabilidades BOLA?",
    "¿Cuál es la diferencia entre RBAC (Role-Based) y ABAC (Attribute-Based)?",
    "¿Por qué una validación a nivel de API Gateway no es suficiente para prevenir BOLA?",
    "¿Qué significa el principio de mínimo privilegio en el diseño de APIs y tokens de acceso?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth02"
  }
}
---

## 1. El Abismo entre Autenticación y Autorización de Objetos

Muchos equipos caen en una trampa fatal: creen que porque su API exige un token JWT válido en cada petición, su sistema es seguro.

```
Petición: GET /api/v1/users/99812/tax-records
Cabecera: Authorization: Bearer eyJhbGciOi... (Emitido válidamente a 'attacker_301')

1. ¿Es un JWT válido? SÍ (Firma matemática correcta).
2. ¿Está expirado? NO (exp está en el futuro).
3. ¿Tiene rol de usuario? SÍ (role: "customer").
4. ¿Es dueño del registro 99812? ¡NADIE LO COMPROBÓ!
➔ Resultado: HTTP 200 OK con los datos fiscales de otra persona.
```

Esta vulnerabilidad se conoce como **BOLA (Broken Object Level Authorization)** o **IDOR (Insecure Direct Object Reference)** y encabeza consistentemente el **#1 del OWASP API Security Top 10**.

---

## 2. Los Dos Niveles de Autorización

Para construir APIs blindadas debes separar la autorización en dos capas independientes:

```
+--------------------------------------------------------------------------------+
|                        LOS DOS NIVELES DE AUTORIZACIÓN                         |
+--------------------------------------------------------------------------------+

1. Autorización a Nivel de Función (Function Level Access Control):
   - Pregunta: ¿Tiene este rol permiso para invocar este verbo y ruta?
   - Ejemplo: ¿Puede un "repartidor" llamar a POST /api/v1/orders?
   - Dónde se evalúa: En el API Gateway o Middleware de la ruta.

2. Autorización a Nivel de Objeto (Object Level Access Control - Anti-BOLA):
   - Pregunta: ¿Tiene este sujeto permiso para interactuar con ESTA instancia exacta?
   - Ejemplo: ¿Es este repartidor el que tiene asignado el pedido #501?
   - Dónde se evalúa: En el Servicio de Dominio / Repositorio de Datos.
```

---

## 3. Modelos de Control de Acceso: RBAC vs ABAC

A medida que las aplicaciones crecen, las reglas de permisos se vuelven más complejas:

### 1. RBAC (Role-Based Access Control)
Asigna permisos a **roles**, y roles a **usuarios**.
* Un usuario tiene roles: `["editor", "billing_admin"]`.
* Un rol tiene permisos: `billing_admin` ➔ `["invoices:read", "invoices:refund"]`.
* **Ventaja:** Simple de entender, administrar y auditar.
* **Limitación:** Se vuelve rígido ante reglas contextuales (*“un doctor puede ver historiales médicos SOLO si está de guardia en ese hospital específico hoy”*).

### 2. ABAC (Attribute-Based Access Control)
Evalúa atributos de cuatro dimensiones en tiempo de ejecución:
1. **Sujeto:** Rol, departamento, antigüedad del usuario.
2. **Acción:** `READ`, `WRITE`, `DELETE`.
3. **Recurso:** Dueño del documento, clasificación de seguridad (confidencial/público).
4. **Entorno / Contexto:** Hora del día, dirección IP de origen, geolocalización, si el dispositivo corporativo está cifrado.

---

## 4. Scopes de OAuth 2.0 y el Principio de Mínimo Privilegio

Cuando un token viaja hacia una API, los **scopes** definen el alcance exacto de la delegación:

```
Sintaxis estándar recomendada: <recurso>:<acción>
- orders:read
- orders:write
- payments:execute
- profile:read
```

### Regla de Oro del Mínimo Privilegio
Si un frontend solo necesita mostrar el historial de pedidos del usuario, el token que solicite debe contener **únicamente `orders:read`**. 

Si ese token se filtra o es capturado por un proxy malicioso, el atacante no podrá emitir reembolsos ni modificar direcciones de entrega, porque la API validará el scope antes de ejecutar operaciones de escritura.

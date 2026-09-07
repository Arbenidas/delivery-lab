---
{
  "id": "AUTH02-L02",
  "moduleId": "AUTH02",
  "order": 2,
  "method": "legacy",
  "slug": "seguridad-en-apis-y-rbac-laboratorio",
  "title": "Implementación de RBAC, Scopes y Defensa contra BOLA en Código",
  "summary": "Implementa middlewares de verificación de scopes, políticas de propiedad en consultas de base de datos y rate limiting defensivo.",
  "estimatedMinutes": 40,
  "objectives": [
    "Construir un middleware de autorización que valide la presencia de roles y scopes exigidos en el token decodificado.",
    "Escribir consultas de persistencia blindadas contra BOLA asociando incondicionalmente el identificador del usuario autenticado con el recurso.",
    "Implementar la estrategia defensiva de responder 404 Not Found en lugar de 403 Forbidden para prevenir la enumeración de recursos ajenos."
  ],
  "prerequisites": [
    "AUTH02-L01"
  ],
  "activities": [
    {
      "id": "predict-401-vs-403",
      "kind": "predict",
      "prompt": "Un cliente realiza dos peticiones a POST /api/admin/tenants. En la primera no incluye cabecera Authorization. En la segunda incluye un JWT válido de un usuario común (role: customer). ¿Qué código de estado HTTP y cabecera estándar debe responder la API en cada caso?",
      "hints": [
        "Petición 1: 401 Unauthorized acompañada de la cabecera 'WWW-Authenticate: Bearer error=\"invalid_token\"' (falló autenticación).",
        "Petición 2: 403 Forbidden (el usuario está autenticado legítimamente, pero su rol no posee privilegios administrativos).",
        "Confundir 401 y 403 es uno de los defectos de diseño más comunes en el desarrollo de APIs."
      ]
    },
    {
      "id": "code-anti-bola-query",
      "kind": "command",
      "prompt": "Revisa la consulta SQL 'SELECT * FROM orders WHERE id = $1'. ¿Cómo debes modificarla para que sea matemáticamente imposible que un usuario consulte un pedido que no le pertenece?",
      "hints": [
        "Nunca confíes en el parámetro de la URL por sí solo.",
        "Añade siempre el filtro de usuario autenticado: 'SELECT * FROM orders WHERE id = $1 AND user_id = $2'.",
        "Si el usuario tiene rol 'admin', la cláusula de seguridad puede permitir la consulta administrativa, pero debe quedar registrada en los logs de auditoría."
      ]
    },
    {
      "id": "docs-enum-protection",
      "kind": "docs",
      "prompt": "Si el usuario 'user_10' solicita GET /orders/999 (que pertenece a 'user_20'), ¿por qué OWASP recomienda devolver HTTP 404 Not Found en lugar de HTTP 403 Forbidden?",
      "hints": [
        "Si respondes 403 Forbidden, le estás confirmando al atacante que el pedido 999 SÍ existe en el sistema y pertenece a otra persona.",
        "Esto le permite enumerar qué identificadores existen y cuáles no mediante un script automatizado.",
        "Al responder 404 Not Found, el atacante no puede distinguir si el pedido no existe o si pertenece a otro usuario, neutralizando el reconocimiento."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "OWASP — Authorization Cheat Sheet",
      "url": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
      "version": "latest",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "RFC 9110 — HTTP Semantics (Status Codes 401 vs 403)",
      "url": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5",
      "version": "RFC 9110",
      "kind": "specification",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué la verificación de pertenencia de un objeto debe hacerse en la capa de datos y no en la interfaz gráfica?",
    "¿Qué impacto tiene en rendimiento filtrar por (id, user_id) y qué índice compuesto de base de datos se debe crear?",
    "¿Cómo evita un middleware de Rate Limiting que un atacante recorra millones de IDs por segundo?",
    "¿Por qué es preferible responder HTTP 404 Not Found en vez de 403 Forbidden cuando un usuario consulta un objeto que no le pertenece?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth02"
  }
}
---

## 1. El Middleware de Autorización por Scopes

En una arquitectura limpia, la verificación de permisos debe encapsularse en middlewares reutilizables antes de que la petición alcance la lógica de negocio.

```typescript
import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedUser {
  id: string;
  role: string;
  scopes: string[];
}

// Factory function para exigir uno o más scopes obligatorios
export function requireScope(requiredScope: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as AuthenticatedUser | undefined;

    // 1. Si no hay usuario en el request context -> Falló AuthN
    if (!user) {
      return res.status(401).json({
        error: 'unauthorized',
        message: 'Credenciales de autenticación ausentes'
      });
    }

    // 2. Si el usuario no posee el scope requerido -> Falló AuthZ
    const hasPermission = user.scopes.includes(requiredScope) || user.role === 'admin';
    if (!hasPermission) {
      return res.status(403).json({
        error: 'forbidden',
        message: `Acceso denegado: se requiere el scope '${requiredScope}'`
      });
    }

    next();
  };
}
```

Uso en las rutas:
```typescript
// Solo clientes con scope 'orders:write' pueden crear o modificar pedidos
router.post('/orders', requireScope('orders:write'), orderController.create);
router.delete('/orders/:id', requireScope('orders:delete'), orderController.cancel);
```

---

## 2. Blindaje contra BOLA en la Capa de Datos

Observa la diferencia entre el código vulnerable y el código profesional blindado contra BOLA:

### ❌ El Código Vulnerable (BOLA / IDOR)
```typescript
// CONTROLADOR VULNERABLE
async function getOrderDetails(req: Request, res: Response) {
  const { orderId } = req.params;
  
  // ¡GRAVE ERROR! Busca por ID sin comprobar de quién es el pedido
  const order = await db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
  
  if (!order.rows[0]) {
    return res.status(404).json({ error: 'Pedido no encontrado' });
  }

  return res.json(order.rows[0]); // El atacante ve cualquier pedido ajeno
}
```

###  El Código Blindado (Anti-BOLA)
```typescript
// CONTROLADOR SEGURO
async function getOrderDetails(req: Request, res: Response) {
  const { orderId } = req.params;
  const currentUser = (req as any).user as AuthenticatedUser;

  // Si es un administrador con auditoría, permitimos acceso global
  if (currentUser.role === 'admin') {
    const order = await db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (!order.rows[0]) return res.status(404).json({ error: 'Pedido no encontrado' });
    return res.json(order.rows[0]);
  }

  // REGLA CRÍTICA: La consulta filtra OBLIGATORIAMENTE por id Y por user_id
  const order = await db.query(
    'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
    [orderId, currentUser.id]
  );

  // Si el pedido pertenece a otro usuario, la consulta devuelve vacío
  if (!order.rows[0]) {
    // Respondemos 404 para NO revelar la existencia de datos ajenos
    return res.status(404).json({ error: 'Pedido no encontrado' });
  }

  return res.json(order.rows[0]);
}
```

---

## 3. Estrategia de Identificadores: De enteros a UUIDv7 / NanoID

Los identificadores enteros auto-incrementales (`id = 1, 2, 3, 4...`) convierten a cualquier API en un blanco fácil para herramientas automáticas de scraping.

| Tipo de ID | Ejemplo | Riesgo de BOLA | Rendimiento en Índices DB |
| :--- | :--- | :--- | :--- |
| **Serial / BigInt** | `49201` | **Crítico:** Fácilmente predecible e iterable con un bucle `for`. | Óptimo (compacto, ordenado en disco). |
| **UUIDv4** | `f47ac10b-58cc-4372-a567-0e02b2c3d479` | **Bajo:** Imposible de adivinar ($2^{122}$ combinaciones). | Pobre (fragmenta árboles B-Tree por no ser secuencial). |
| **UUIDv7 (Estándar Moderno)** | `018d3b84-63cb-711e-92b4-e4ad77a3d901` | **Bajo:** Criptográficamente impredecible. | **Excelente** (ordenado por tiempo, sin fragmentación de índices). |

---

## 4. Rate Limiting Defensivo por Token

Incluso con IDs impredecibles, un atacante puede intentar millones de combinaciones. Debes proteger la API con limitación de tasa basada en el identificador del usuario:

```typescript
import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // Ventana de 1 minuto
  max: 60,              // Máximo 60 peticiones por minuto por usuario
  keyGenerator: (req) => {
    // Si el usuario está autenticado, limitamos por su ID de usuario
    // Si no lo está, limitamos por su IP pública
    return (req as any).user?.id || req.ip;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: 'too_many_requests',
      message: 'Límite de peticiones excedido. Intenta de nuevo en 60 segundos.'
    });
  }
});
```

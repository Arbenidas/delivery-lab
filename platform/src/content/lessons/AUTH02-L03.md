---
{
  "id": "AUTH02-L03",
  "moduleId": "AUTH02",
  "order": 3,
  "method": "legacy",
  "slug": "seguridad-en-apis-y-rbac-incidente",
  "title": "Incidente: La filtración masiva por BOLA en la API de entregas",
  "summary": "Análisis post-mortem de una filtración masiva de datos fiscales por escalada horizontal (BOLA) y diseño de la defensa integral multicapa.",
  "estimatedMinutes": 45,
  "objectives": [
    "Analizar la secuencia forense de una filtración de datos personales mediante enumeración sistemática de identificadores directos.",
    "Implementar contención inmediata: revocación del token del atacante, rate limiting dinámico y hotfix de pertenencia en el repositorio.",
    "Diseñar pruebas automatizadas de regresión de seguridad que verifiquen el bloqueo de accesos cruzados entre usuarios no autorizados."
  ],
  "prerequisites": [
    "AUTH02-L02"
  ],
  "activities": [
    {
      "id": "diagnostica-incidente",
      "kind": "debug",
      "prompt": "Un atacante extrajo 45,000 facturas con datos bancarios en 15 minutos. El panel de observabilidad marcaba 100% de éxito (HTTP 200) y cero errores 500. ¿Por qué los dashboards tradicionales de operaciones fallaron en alertar de este ataque?",
      "hints": [
        "Desde la perspectiva de disponibilidad y errores de servidor, todas las peticiones se completaron en 45ms con código 200 OK.",
        "El atacante no envió payloads malformados ni intentó inyecciones SQL que disparen excepciones no controladas.",
        "Para detectar BOLA se requiere observabilidad de comportamiento: alertar cuando un solo usuario consulta más de 100 entidades distintas en un lapso de 5 minutos."
      ]
    },
    {
      "id": "argumenta-correccion",
      "kind": "explain",
      "prompt": "Describe las dos fases de respuesta ante el incidente: la contención inmediata en 10 minutos vs la solución estructural de arquitectura.",
      "hints": [
        "Contención inmediata: 1) Revocar el Refresh Token y bloquear el ID del atacante en Redis. 2) Aplicar una regla de Rate Limiting temporal en Cloud Armor/Gateway de máximo 5 peticiones/minuto en /api/invoices/*. 3) Notificar al oficial de privacidad según GDPR/normativas locales.",
        "Solución estructural: 1) Modificar la consulta del repositorio para exigir AND user_id = :userId. 2) Migrar la columna pública expuesta de serial a UUIDv7. 3) Escribir pruebas automatizadas de seguridad en el pipeline."
      ]
    },
    {
      "id": "transfiere-regla",
      "kind": "transfer",
      "prompt": "Escribe el esqueleto de una prueba de integración en Jest o Newman que simule dos usuarios (Alice y Bob) y certifique que Alice recibe 404 al solicitar una orden de Bob.",
      "hints": [
        "1. Obtener tokenJWT para Alice y para Bob; con el de Bob, crear 'orden_bob_123'.",
        "2. Con el token de Alice, ejecutar GET /api/orders/orden_bob_123.",
        "3. Aserción obligatoria: expect(response.status).toBe(404). Si responde 200, la prueba falla y rompe el despliegue."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "OWASP API Security Top 10 — API1:2023 BOLA",
      "url": "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/",
      "version": "2023 / 2026",
      "kind": "security",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "CISA — Alert (AA22-257A) Securing Web Applications and APIs",
      "url": "https://www.cisa.gov/news-events/cybersecurity-advisories/aa22-257a",
      "version": "latest",
      "kind": "security",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué un ataque de BOLA no genera errores 500 en los logs del servidor?",
    "¿Qué es Row-Level Security (RLS) en PostgreSQL y cómo previene BOLA a nivel del motor de base de datos?",
    "¿Cómo debe responder un equipo de ingeniería ante una fuga masiva de datos según el protocolo de incidentes?",
    "¿Qué métricas de comportamiento permiten a un WAF o SIEM alertar tempranamente de un escaneo horizontal de IDs?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth02"
  }
}
---

## 1. El Incidente: La Descarga Silenciosa de 45,000 Facturas

A las 14:20 de un viernes, el equipo de soporte recibió un correo con el asunto: *“Reporte de vulnerabilidad crítica en su API”*. Un investigador de seguridad adjuntaba una muestra con 100 facturas confidenciales de clientes corporativos, incluyendo nombres de empresas, direcciones fiscales y números de cuenta bancaria.

Al revisar los logs de acceso de Cloud Run, el equipo confirmó lo peor:

```
[LOGS AUDIT]
11:02:15 - IP 189.201.44.12 - GET /api/v1/invoices/10001 - 200 OK (User: usr_test_01)
11:02:15 - IP 189.201.44.12 - GET /api/v1/invoices/10002 - 200 OK (User: usr_test_01)
11:02:16 - IP 189.201.44.12 - GET /api/v1/invoices/10003 - 200 OK (User: usr_test_01)
...
11:17:42 - IP 189.201.44.12 - GET /api/v1/invoices/55000 - 200 OK (User: usr_test_01)

Total facturas exfiltradas: 45,000 registros en 15 minutos y 27 segundos.
```

---

## 2. ¿Por qué Falló la Observabilidad Tradicional?

Durante los 15 minutos que duró la extracción, los dashboards de Datadog y Google Cloud Monitoring se mantuvieron en **verde perfecto**:

* La tasa de errores HTTP 5xx fue del **0.0%**.
* La latencia promedio se mantuvo por debajo de **35 milisegundos**.
* La utilización de CPU en los contenedores no superó el **40%**.

El atacante no usó exploits de memoria, inyecciones SQL ni provocó caídas de servicio. **Usó la API exactamente como fue diseñada**, salvo por una sola diferencia: en cada petición incrementó en uno el número de la factura en la URL.

---

## 3. Causa Raíz Técnica

El equipo de desarrollo había implementado correctamente la autenticación JWT con un middleware en la ruta:

```typescript
// Ruta protegida por JWT
router.get('/invoices/:id', requireAuth, invoiceController.getById);
```

Sin embargo, en el controlador del servicio de facturación, el código confiaba ciegamente en el parámetro de la ruta:

```typescript
// FALLO DE ARQUITECTURA (BOLA)
async function getById(req: Request, res: Response) {
  const invoiceId = req.params.id;
  
  // Se asume que si el usuario tiene un token válido, tiene derecho a ver este ID
  const invoice = await invoiceService.findInvoice(invoiceId);
  
  if (!invoice) return res.status(404).send('Not Found');
  return res.json(invoice);
}
```

La autenticación validaba que el atacante era un cliente registrado (`usr_test_01`), pero **ninguna línea de código validaba que la factura `10002` le perteneciera a él y no a otra empresa**.

---

## 4. El Plan de Remediación Integral (Defensa en Profundidad)

Para erradicar definitivamente la vulnerabilidad y evitar que vuelva a ocurrir, se implementaron 3 capas de defensa:

### Capa 1: Validación Incondicional de Propiedad en el Repositorio
Se reescribieron todos los métodos de consulta para exigir el contexto de identidad del usuario autenticado:

```typescript
// CÓDIGO CORREGIDO Y BLINDADO
async function findInvoice(invoiceId: string, currentUser: AuthenticatedUser) {
  // Solo los administradores con permiso de auditoría pueden consultar facturas ajenas
  if (currentUser.role === 'billing_auditor') {
    return await db.invoices.findUnique({ where: { id: invoiceId } });
  }

  // Clientes normales SOLO pueden encontrar facturas que tengan su userId
  return await db.invoices.findFirst({
    where: {
      id: invoiceId,
      userId: currentUser.id
    }
  });
}
```

### Capa 2: Sustitución de IDs Secuenciales por UUIDv7
Se dejó de exponer la columna entera auto-incremental `id: 10001` en las URLs y se reemplazó por un identificador público `public_id` basado en UUIDv7:

```
Antes: https://api.deliverylab.dev/v1/invoices/10002 (Predecible con bucle)
Ahora: https://api.deliverylab.dev/v1/invoices/inv_018d3b84-63cb-711e-92b4-e4ad77a3d901 (Impredecible)
```

### Capa 3: Test de Regresión de Seguridad en CI/CD
Se incorporó una prueba obligatoria en el pipeline de GitHub Actions que falla el build si algún endpoint permite acceso horizontal cruzado:

```typescript
describe('Anti-BOLA Security Test Suite', () => {
  it('Alice no debe poder acceder a la factura de Bob (debe responder 404)', async () => {
    // 1. Bob crea una factura
    const bobInvoice = await createInvoiceAs(bobToken, { amount: 500 });

    // 2. Alice intenta consultar la factura de Bob
    const response = await request(app)
      .get(`/api/v1/invoices/${bobInvoice.id}`)
      .set('Authorization', `Bearer ${aliceToken}`);

    // 3. Debe responder 404 Not Found (nunca 200 ni 403)
    expect(response.status).toBe(404);
  });
});
```

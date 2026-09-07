---
{
  "id": "FLUT05-L02",
  "moduleId": "FLUT05",
  "order": 2,
  "method": "legacy",
  "slug": "estructuracion-flexible-row-column-expanded-flexible-y-renderflex-overflow",
  "title": "Estructuración flexible: Row, Column, Expanded, Flexible y RenderFlex Overflow",
  "summary": "Domina la distribución unidimensional en Flutter, el cálculo de restricciones en mainAxis y crossAxis, y la resolución definitiva del temido error RenderFlex overflowed.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Estructuración flexible: Row, Column, Expanded, Flexible y RenderFlex Overflow.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT05-L01"
  ],
  "activities": [
    {
      "id": "flut05-l02-act01",
      "kind": "predict",
      "prompt": "Alinear información de un pedido (icono, texto de estado y precio) distribuyendo el espacio de forma equilibrada. Crea un widget Row que contenga un icono de motocicleta, un texto de estado 'En Camino' y un precio. Utiliza MainAxisAlignment.spaceBetween y CrossAxisAlignment.center.",
      "hints": [
        "Establece mainAxisAlignment: MainAxisAlignment.spaceBetween.",
        "Usa crossAxisAlignment: CrossAxisAlignment.center para alineación vertical.",
        "Asegúrate de que el contenedor padre provea un ancho acotado."
      ]
    },
    {
      "id": "flut05-l02-act02",
      "kind": "explain",
      "prompt": "Prevenir que un texto largo de dirección de entrega desborde horizontalmente la pantalla del repartidor. Envuelve el widget Text que contiene la dirección de entrega dentro de un Expanded para obligarlo a consumir el espacio disponible sin desbordar el Row.",
      "hints": [
        "Envuelve el Text en Expanded(child: Text(..., overflow: TextOverflow.ellipsis)).",
        "Expanded aplica una restricción estricta (tight) forzando al hijo a tomar el espacio restante.",
        "Si quieres que solo tome lo que necesita hasta un máximo, usa Flexible(fit: FlexFit.loose)."
      ]
    },
    {
      "id": "flut05-l02-act03",
      "kind": "debug",
      "prompt": "Asignar proporciones de 2/3 y 1/3 a dos columnas de resumen de pedido utilizando flex. En un Row, coloca dos widgets Expanded con flex: 2 para el desglose de productos y flex: 1 para los botones de acción rápida.",
      "hints": [
        "El segundo Expanded debe tener flex: 1.",
        "La suma total de flex es 3 (2 + 1), repartiendo proporcionalmente los píxeles libres.",
        "Expanded es idéntico a Flexible con fit: FlexFit.tight."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Layouts in Flutter",
      "url": "https://docs.flutter.dev/ui/layout",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Row class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/Row-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Understanding constraints",
      "url": "https://docs.flutter.dev/ui/layout/constraints",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia matemática y de comportamiento entre Expanded y Flexible(fit: FlexFit.loose)?",
    "¿Por qué un Row dentro de otro Row sin Expanded puede provocar un error de 'unbounded width'?",
    "¿Qué representan MainAxis y CrossAxis en una Column frente a un Row?",
    "¿Cómo ayuda TextOverflow.ellipsis en combinación con Expanded a evitar el RenderFlex overflow en textos dinámicos?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut05-l02"
  }
}
---

# Estructuración flexible: Row, Column, Expanded, Flexible y RenderFlex Overflow

El sistema de renderizado de Flutter se rige por una regla de oro universal:

> **Constraints go down. Sizes go up. Parent sets position.**  
> (Las restricciones bajan. Los tamaños suben. El padre decide la posición.)

Cuando compones interfaces en Delivery Lab para la aplicación de repartidores o clientes, la inmensa mayoría de las pantallas se organizan mediante composiciones unidimensionales: filas horizontales (`Row`) y columnas verticales (`Column`).

Comprender cómo distribuyen el espacio y por qué ocurre la temida franja amarilla y negra de **RenderFlex Overflow** es el conocimiento que distingue a un desarrollador novato de uno profesional.

---

## 1. El modelo Flex: MainAxis vs CrossAxis

Tanto `Row` como `Column` heredan de `Flex`. La única diferencia entre ellos es la orientación del eje principal (`direction: Axis.horizontal` para `Row` y `direction: Axis.vertical` para `Column`).

| Concepto | `Row` | `Column` |
| :--- | :--- | :--- |
| **MainAxis (Eje Principal)** | Horizontal (X) | Vertical (Y) |
| **CrossAxis (Eje Cruzado)** | Vertical (Y) | Horizontal (X) |
| **MainAxisSize** | `MainAxisSize.max` (por defecto, ocupa todo el ancho) | `MainAxisSize.max` (por defecto, ocupa todo el alto) |
| **MainAxisAlignment** | Controla espaciado horizontal (`start`, `center`, `spaceBetween`, etc.) | Controla espaciado vertical (`start`, `center`, `spaceEvenly`, etc.) |
| **CrossAxisAlignment** | Controla alineación vertical (`start`, `center`, `stretch`, etc.) | Controla alineación horizontal (`start`, `center`, `stretch`, etc.) |

```dart
// Tarjeta de estatus de entrega en Delivery Lab
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  crossAxisAlignment: CrossAxisAlignment.center,
  children: [
    Row(
      children: const [
        Icon(Icons.timer_outlined, color: Colors.amber),
        SizedBox(width: 8),
        Text('Tiempo estimado: 18 min'),
      ],
    ),
    Chip(
      label: const Text('En Ruta'),
      backgroundColor: Colors.amber.shade100,
    ),
  ],
)
```

---

## 2. Anatomía del RenderFlex Overflow

¿Por qué ocurre el error `A RenderFlex overflowed by 48 pixels on the right`?

### La causa raíz
Un `Row` ofrece a sus hijos **ancho infinito** en su eje principal por defecto. Les dice: *"Mídete tú mismo y dime cuánto ancho quieres"*.

Si tienes un `Text` con una dirección larga como `"Avenida de los Insurgentes Sur 1602, Colonia Crédito Constructor, Delegación Benito Juárez, Ciudad de México"`, el widget `Text` mide su contenido en una sola línea y responde: *"Necesito 680 píxeles"*.

Si la pantalla de un teléfono móvil mide 390 píxeles de ancho y ya hay iconos presentes:
$$390\text{ px (disponibles)} - 680\text{ px (solicitados)} = -290\text{ px}$$

Al no poder recortar ni recolocar al hijo, el motor `RenderFlex` lanza una excepción de diseño y dibuja una advertencia visual a rayas amarillas y negras en modo depuración.

```
┌───────────────────────────────┐
│ [Icon]  Av. Insurgentes Sur... ░░░░░░░ <- OVERFLOW!
└───────────────────────────────┘
```

---

## 3. La solución: Expanded y Flexible

Para resolver el overflow, debes cambiar la regla de medición: en lugar de dejar que el hijo elija su tamaño, le impones que se adapte al espacio que sobra.

### `Expanded`
Fuerza al widget hijo a ocupar **exactamente todo el espacio restante** en el eje principal.

```dart
Row(
  children: [
    const Icon(Icons.location_on, color: Colors.red),
    const SizedBox(width: 8),
    // Expanded le pasa una restricción de ancho finito al Text
    Expanded(
      child: Text(
        'Avenida Insurgentes Sur 1602, Benito Juárez, CDMX',
        maxLines: 1,
        overflow: TextOverflow.ellipsis, // Corta con "..." si excede
      ),
    ),
    IconButton(
      icon: const Icon(Icons.navigation),
      onPressed: () {},
    ),
  ],
)
```

### `Flexible` vs `Expanded`
`Expanded` es simplemente un azúcar sintáctico de `Flexible` con `fit: FlexFit.tight`:

```dart
// Estas dos líneas son EXACTAMENTE equivalentes:
Expanded(child: myWidget);
Flexible(fit: FlexFit.tight, child: myWidget);
```

- **`FlexFit.tight` (Expanded)**: El hijo está obligado a expandirse y llenar el 100% del espacio asignado, aunque su contenido sea más pequeño.
- **`FlexFit.loose` (Flexible)**: El hijo puede medir como máximo el espacio asignado, pero si su contenido mide menos, solo consume lo que necesita sin forzar espacio en blanco adicional.

```dart
// Flexible permite que el botón use solo lo que necesite, sin desbordar
Row(
  children: [
    Flexible(
      fit: FlexFit.loose,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        color: Colors.blue.shade50,
        child: const Text('Filtro: Activos'),
      ),
    ),
  ],
)
```

---

## 4. Distribución proporcional con el factor `flex`

Cuando múltiples hijos usan `Expanded` dentro del mismo `Row` o `Column`, puedes repartir el espacio en ratios exactos mediante el parámetro entero `flex`:

$$\text{Espacio del hijo } i = \text{Espacio libre} \times \frac{\text{flex}_i}{\sum \text{flex}}$$

```dart
// En Delivery Lab: Panel de métricas (70% pedidos completados vs 30% cancelados)
Row(
  children: [
    Expanded(
      flex: 7, // 70% del ancho
      child: MetricCard(
        title: 'Entregados',
        count: 142,
        color: Colors.green,
      ),
    ),
    const SizedBox(width: 8),
    Expanded(
      flex: 3, // 30% del ancho
      child: MetricCard(
        title: 'Cancelados',
        count: 6,
        color: Colors.red,
      ),
    ),
  ],
)
```

---

## 5. Trampas comunes y cómo evitarlas

1. **`Expanded` dentro de un `ListView` sin altura definida**:
   `ListView` tiene altura infinita en su eje vertical. Colocar un `Expanded` directo dentro de un `ListView` produce un error fatal de `unbounded height`. Usa tamaños fijos (`SizedBox`) o `shrinkWrap`.
2. **`Row` anidado dentro de otro `Row`**:
   Si metes un `Row` dentro de otro `Row` y el hijo interior contiene un `Expanded`, Flutter no sabrá cuánto medir porque el padre exterior no tenía una restricción acotada. Envuelve el `Row` interno en `Expanded`.

Dominando `Row`, `Column`, `Expanded` y `Flexible`, tienes el control absoluto de cualquier pantalla móvil responsiva.

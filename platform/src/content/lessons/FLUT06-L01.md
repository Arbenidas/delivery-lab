---
{
  "id": "FLUT06-L01",
  "moduleId": "FLUT06",
  "order": 1,
  "method": "legacy",
  "slug": "deteccion-de-toques-y-feedback-tactil-gesturedetector-vs-inkwell-con-material",
  "title": "Detección de toques y feedback táctil: GestureDetector vs InkWell con Material",
  "summary": "Comprende la gestión de gestos del usuario en pantallas táctiles, la diferencia de hit testing y cómo renderizar efectos de onda (ripple) correctamente usando la capa de tinta Material.",
  "estimatedMinutes": 20,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Detección de toques y feedback táctil: GestureDetector vs InkWell con Material.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT05-L03"
  ],
  "activities": [
    {
      "id": "flut06-l01-act01",
      "kind": "predict",
      "prompt": "Detectar toques simples, dobles toques y pulsaciones largas en una tarjeta de pedido de Delivery Lab. Envuelve un Container en un GestureDetector e implementa los callbacks onTap, onDoubleTap y onLongPress imprimiendo mensajes en consola.",
      "hints": [
        "onTap: () => print('Tap detectado')",
        "onDoubleTap: () => print('Doble tap detectado')",
        "onLongPress: () => print('Pulsación prolongada')"
      ]
    },
    {
      "id": "flut06-l01-act02",
      "kind": "explain",
      "prompt": "Resolver el problema del 'efecto ripple invisible' envolviendo el InkWell dentro de un ancestro Material. Crea una tarjeta con esquinas redondeadas que muestre la onda de tinta (splash) de Material al ser presionada por el repartidor.",
      "hints": [
        "InkWell dibuja en el lienzo del widget Material ancestro más cercano.",
        "Si pones color en el Container hijo de Material, tapas la tinta.",
        "Usa Material(color: Colors.blue, borderRadius: BorderRadius.circular(8), child: InkWell(...))."
      ]
    },
    {
      "id": "flut06-l01-act03",
      "kind": "debug",
      "prompt": "Hacer que los espacios vacíos y transparentes de un GestureDetector también detecten toques. Configura el parámetro behavior con HitTestBehavior.opaque para que toda el área del contenedor responda al toque, no solo las letras del texto.",
      "hints": [
        "behavior: HitTestBehavior.opaque permite registrar toques en píxeles transparentes.",
        "Por defecto, HitTestBehavior.deferToChild solo detecta toques en las partes no transparentes de los widgets hijos.",
        "HitTestBehavior.translucent permite que tanto este detector como los widgets detrás de él reciban el evento."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Adding interactivity to your Flutter app",
      "url": "https://docs.flutter.dev/ui/interactivity",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "InkWell class documentation",
      "url": "https://api.flutter.dev/flutter/material/InkWell-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "GestureDetector class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/GestureDetector-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué un InkWell colocado directamente sobre un Container con color no muestra la animación de onda?",
    "¿Cuáles son las diferencias clave entre GestureDetector e InkWell en cuanto a diseño y plataforma?",
    "¿Qué significan deferToChild, opaque y translucent en HitTestBehavior?",
    "¿Cómo cancela Flutter un gesto cuando el usuario inicia un desplazamiento (scroll) mientras su dedo toca un botón?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut06-l01"
  }
}
---

# Detección de toques y feedback táctil: GestureDetector vs InkWell con Material

En una aplicación móvil interactiva, cada acción del usuario exige dos cosas indispensables:
1. **Detección precisa del gesto**: Saber si fue un toque corto (`tap`), un toque doble, una pulsación prolongada (`longPress`), o un arrastre (`pan/drag`).
2. **Retroalimentación táctil instantánea**: Confirmar visualmente al usuario que su toque fue registrado antes incluso de que la red o la base de datos responda.

Flutter ofrece dos widgets fundamentales para este propósito: `GestureDetector` e `InkWell`. Aunque ambos capturan gestos, operan en niveles arquitectónicos completamente distintos.

---

## 1. `GestureDetector`: Detección agnóstica de gestos crudos

`GestureDetector` es un widget sin opinión visual ni dependencia de Material Design. Es puramente funcional: intercepta eventos de puntero crudos (`PointerDownEvent`, `PointerMoveEvent`, `PointerUpEvent`) y los traduce en gestos semánticos.

```dart
GestureDetector(
  onTap: () => print('Pedido seleccionado'),
  onDoubleTap: () => print('Pedido marcado como prioritario'),
  onLongPress: () => print('Menú contextual abierto'),
  onHorizontalDragEnd: (details) {
    if (details.primaryVelocity != null && details.primaryVelocity! < 0) {
      print('Deslizado a la izquierda: Marcar entregado');
    }
  },
  child: Container(
    padding: const EdgeInsets.all(16),
    child: const Text('Pedido #8429'),
  ),
)
```

### El misterio del `HitTestBehavior`
¿Alguna vez creaste un `Row` con dos textos en los extremos y notaste que al tocar en el espacio vacío del medio no ocurría nada?

Esto se debe al algoritmo de **Hit Testing**. Por defecto, `GestureDetector` utiliza `HitTestBehavior.deferToChild`: solo captura eventos en las coordenadas exactas donde sus widgets hijos tienen contenido opaco dibujado.

| Opción | Comportamiento |
| :--- | :--- |
| `HitTestBehavior.deferToChild` | Solo responde si un hijo opaco es tocado directamente. Espacios vacíos son transparentes al toque. |
| `HitTestBehavior.opaque` | Toda la caja delimitadora (bounding box) absorbe el toque, incluyendo espacios vacíos o transparentes. |
| `HitTestBehavior.translucent` | Responde en toda su área pero además permite que widgets que estén por debajo en un `Stack` también reciban el evento. |

```dart
// Siempre usa opaque en filas interactivas con espacios intermedios
GestureDetector(
  behavior: HitTestBehavior.opaque,
  onTap: () => abrirDetallePedido(pedidoId),
  child: Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: const [
      Text('Ver comprobante'),
      Icon(Icons.chevron_right),
    ],
  ),
)
```

---

## 2. `InkWell`: Retroalimentación táctil con Material Splash

`InkWell` pertenece a la librería de Material Design. No solo detecta toques, sino que proyecta una animación de onda expansiva (**ripple effect**) que nace exactamente desde las coordenadas `(x, y)` donde el usuario posó su dedo.

### El error clásico: ¿Por qué no se ve mi onda de tinta?
Muchos desarrolladores cometen este error:

```dart
// ❌ INCORRECTO: La onda NO se ve
Container(
  color: Colors.amber, // <- Dibuja una capa de pintura sobre el lienzo
  child: InkWell(
    onTap: () {},
    child: const Text('Aceptar pedido'),
  ),
)
```

**Explicación técnica**: `InkWell` proyecta su tinta en el lienzo del widget `Material` más cercano en el árbol de widgets. El `Container` dibuja su color opaco **después** de ese lienzo, tapando por completo la animación de la tinta.

### La forma correcta: Usar `Material` o `Ink`

```dart
// Opción A: Envolver con Material y usar su color y borderRadius
Material(
  color: Colors.amber,
  borderRadius: BorderRadius.circular(12),
  child: InkWell(
    borderRadius: BorderRadius.circular(12), // Para recortar el ripple
    splashColor: Colors.amberAccent.shade700,
    onTap: () {
      print('Pedido aceptado');
    },
    child: const Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
      child: Text(
        'Aceptar pedido',
        style: TextStyle(fontWeight: FontWeight.bold),
      ),
    ),
  ),
)

// Opción B: Usar el widget Ink si necesitas decoraciones complejas
Ink(
  decoration: BoxDecoration(
    gradient: const LinearGradient(
      colors: [Colors.orange, Colors.deepOrange],
    ),
    borderRadius: BorderRadius.circular(12),
  ),
  child: InkWell(
    borderRadius: BorderRadius.circular(12),
    onTap: () {},
    child: const Padding(
      padding: EdgeInsets.all(16),
      child: Text('Recoger en restaurante', style: TextStyle(color: Colors.white)),
    ),
  ),
)
```

---

## 3. ¿Cuándo usar cada uno?

```
¿Necesitas feedback visual nativo de Material (ripple / ondas)?
  ├── SÍ ──> ¿Estás dentro del ecosistema Material Design?
  │            └── SÍ: Usa InkWell con Material / Ink.
  └── NO ──> ¿Necesitas gestos avanzados (swipe, pinch, arrastre) o diseño personalizado agnóstico?
               └── SÍ: Usa GestureDetector con HitTestBehavior.opaque.
```

Conocer cómo interactúan el árbol de renderizado, el lienzo de `Material` y el Hit Testing te garantiza componentes interactivos profesionales, reactivos y sin sorpresas visuales.

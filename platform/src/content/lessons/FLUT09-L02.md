---
{
  "id": "FLUT09-L02",
  "moduleId": "FLUT09",
  "order": 2,
  "method": "legacy",
  "slug": "mini-proyecto-delivery-tracker-app-login-catalogo-y-seguimiento-en-vivo-con-hero-y-animatedcontainer",
  "title": "Mini-Proyecto Delivery Tracker App: login, catálogo y seguimiento en vivo con Hero y AnimatedContainer",
  "summary": "Integra todos los módulos construyendo una aplicación móvil completa: inicio de sesión, catálogo responsivo y pantalla de tracking en tiempo real con transiciones cinematográficas Hero.",
  "estimatedMinutes": 35,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Mini-Proyecto Delivery Tracker App: login, catálogo y seguimiento en vivo con Hero y AnimatedContainer.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT09-L01"
  ],
  "activities": [
    {
      "id": "flut09-l02-act01",
      "kind": "predict",
      "prompt": "Hacer que la foto de un platillo vuele y crezca suavemente desde la tarjeta del catálogo hasta la cabecera de la pantalla de detalle. Envuelve la imagen del producto en un widget Hero con tag único tag: 'product-image-${product.id}' en ambas pantallas.",
      "hints": [
        "El tag debe coincidir exactamente en ambas pantallas.",
        "Asegúrate de que el tag sea único para cada producto (ej. combinando el ID).",
        "Hero anima automáticamente posición, tamaño y recorte de bordes durante la transición de ruta."
      ]
    },
    {
      "id": "flut09-l02-act02",
      "kind": "explain",
      "prompt": "Transformar el ancho y color de una barra de progreso según el pedido pase de 'En Cocina' (33%) a 'En Camino' (66%) y 'Entregado' (100%). Construye un AnimatedContainer con duration: Duration(milliseconds: 600), curve: Curves.easeInOut y ancho dinámico calculado por porcentaje.",
      "hints": [
        "width: MediaQuery.of(context).size.width * progressPercentage,",
        "decoration: BoxDecoration(color: progressPercentage == 1.0 ? Colors.green : Colors.orange, borderRadius: BorderRadius.circular(4)),",
        "AnimatedContainer no requiere AnimationController explícito; interpola propiedades automáticamente."
      ]
    },
    {
      "id": "flut09-l02-act03",
      "kind": "debug",
      "prompt": "Integrar navegación, estado reactivo y cliente de datos en un flujo unificado y sin fisuras. Verifica que el usuario inicie sesión, agregue ítems al carrito, confirme el pedido y sea redirigido a la pantalla de tracking en tiempo real.",
      "hints": [
        "context.go('/orders/${order.id}/tracking');",
        "Limpia el carrito con ref.read(cartNotifierProvider.notifier).clear();",
        "El tracking lee el Stream en tiempo real y actualiza el AnimatedContainer."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Hero animations in Flutter",
      "url": "https://docs.flutter.dev/ui/animations/hero-animations",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "AnimatedContainer class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/AnimatedContainer-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter tutorials and codelabs",
      "url": "https://docs.flutter.dev/get-started/codelab",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cómo resuelve el widget Hero el cálculo de posición entre dos árboles de widgets diferentes?",
    "¿Por qué AnimatedContainer es la forma más rápida y limpia de implementar animaciones implícitas en Flutter?",
    "¿Cómo interactúan GoRouter, Riverpod y Dio para mantener un flujo limpio y desacoplado de la interfaz?",
    "¿Qué medidas de seguridad y UX deben aplicarse en la pantalla de tracking en caso de pérdida de conexión a internet?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut09-l02"
  }
}
---

# Mini-Proyecto Delivery Tracker App: login, catálogo y seguimiento en vivo con Hero y AnimatedContainer

Ha llegado el momento cumbre: ensamblar todos los conocimientos de la escuela de Flutter en una aplicación real, responsiva y de grado comercial: **Delivery Tracker App**.

El mini-proyecto combina:
1. **Autenticación con formulario validado** y almacenamiento seguro de token con `FlutterSecureStorage`.
2. **Catálogo virtualizado** con `GridView.builder` y gestión de carrito con `Riverpod`.
3. **Transición compartida cinemática** con el widget `Hero`.
4. **Pantalla de rastreo en vivo** con barra de estado animada mediante `AnimatedContainer` y consumo de Stream en tiempo real.

---

## 1. La magia de las animaciones cinemáticas con `Hero`

El widget `Hero` es una de las joyas de Flutter. Permite que un elemento visual (como la foto de una pizza o el avatar del repartidor) "vuele" de una pantalla a otra durante una transición de ruta de `GoRouter`.

### La regla del `tag`
Para que Flutter vincule ambos widgets, ambos deben estar envueltos en un `Hero` con **exactamente el mismo string identificador (`tag`)**:

```dart
// Pantalla A (Catálogo de productos)
Hero(
  tag: 'product-hero-${product.id}',
  child: ClipRRect(
    borderRadius: BorderRadius.circular(12),
    child: Image.network(product.imageUrl, width: 90, height: 90, fit: BoxFit.cover),
  ),
)

// Pantalla B (Detalle del producto / Tracking)
Hero(
  tag: 'product-hero-${product.id}', // MISMO TAG
  child: ClipRRect(
    borderRadius: const BorderRadius.vertical(bottom: Radius.circular(24)),
    child: Image.network(product.imageUrl, width: double.infinity, height: 260, fit: BoxFit.cover),
  ),
)
```

Durante la animación de navegación, Flutter extrae temporalmente el widget a una capa de superposición (`Overlay`), interpola su tamaño y posición en coordenadas de pantalla global y lo deposita suavemente en el árbol de la nueva ruta.

---

## 2. Animaciones implícitas con `AnimatedContainer`

En lugar de crear un `AnimationController`, registrar listeners manuales y llamar a `vsync`, Flutter ofrece **widgets animados implícitos**.

Si cambias cualquier propiedad de un `AnimatedContainer` (ancho, alto, color, bordes, margen) y la interfaz se reconstruye, el widget interpola automáticamente los valores entre el estado anterior y el nuevo a lo largo de la duración especificada:

```dart
class LiveTrackingProgressBar extends StatelessWidget {
  final double progressRatio; // 0.33 (Cocina), 0.66 (En Camino), 1.0 (Entregado)

  const LiveTrackingProgressBar({super.key, required this.progressRatio});

  Color _getProgressColor() {
    if (progressRatio >= 1.0) return Colors.green;
    if (progressRatio >= 0.66) return Colors.orange;
    return Colors.blue;
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width - 32;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Progreso del pedido', style: TextStyle(fontWeight: FontWeight.bold)),
            Text('${(progressRatio * 100).toInt()}%'),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          height: 10,
          decoration: BoxDecoration(
            color: Colors.grey.shade200,
            borderRadius: BorderRadius.circular(5),
          ),
          child: Align(
            alignment: Alignment.centerLeft,
            // AnimatedContainer interpola el ancho y color automáticamente
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 700),
              curve: Curves.fastOutSlowIn,
              width: screenWidth * progressRatio,
              decoration: BoxDecoration(
                color: _getProgressColor(),
                borderRadius: BorderRadius.circular(5),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
```

---

## 3. Arquitectura completa de la pantalla de Tracking

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class OrderTrackingScreen extends ConsumerWidget {
  final String orderId;

  const OrderTrackingScreen({super.key, required this.orderId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final trackingAsync = ref.watch(liveTrackingStreamProvider(orderId));

    return Scaffold(
      appBar: AppBar(
        title: Text('Seguimiento #$orderId'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.go('/orders'),
        ),
      ),
      body: trackingAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error de conexión: $e')),
        data: (trackingState) {
          return Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                // 1. Barra de progreso animada
                LiveTrackingProgressBar(progressRatio: trackingState.ratio),
                const SizedBox(height: 24),

                // 2. Tarjeta del repartidor
                Card(
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundImage: NetworkImage('https://images.deliverylab.dev/driver.jpg'),
                    ),
                    title: Text(trackingState.driverName),
                    subtitle: Text('Tiempo estimado: ${trackingState.etaMinutes} min'),
                    trailing: IconButton(
                      icon: const Icon(Icons.phone, color: Colors.green),
                      onPressed: () {},
                    ),
                  ),
                ),
                const SizedBox(height: 16),

                // 3. Dirección y estatus
                Text(
                  trackingState.statusMessage,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
```

Al compilar este mini-proyecto, tienes una aplicación de clase mundial que demuestra cómo se crea software en empresas de tecnología líderes a nivel global.

---
{
  "id": "FLUT02-L03",
  "moduleId": "FLUT02",
  "order": 3,
  "method": "legacy",
  "slug": "programacion-asincrona-futures-streams-y-generadores",
  "title": "Programación asíncrona: Futures, Streams y generadores async*",
  "summary": "Domina el Event Loop de Dart, operaciones diferidas con Future, flujos continuos reactivos con Stream y generadores con async* y yield.",
  "estimatedMinutes": 35,
  "objectives": [
    "Comprender el modelo de ejecución de un solo hilo (Single Threaded Event Loop) en Dart y las colas de Microtasks vs Events.",
    "Manejar operaciones diferidas únicas con Future, async/await y bloques try/catch/finally.",
    "Procesar secuencias continuas de datos reactivos en tiempo real mediante Streams y StreamSubscription.",
    "Crear generadores asíncronos reactivos usando async* y la palabra clave yield."
  ],
  "prerequisites": [
    "FLUT02-L02"
  ],
  "activities": [
    {
      "id": "future-vs-stream-choice",
      "kind": "predict",
      "prompt": "En una app de entregas, ¿cuándo es adecuado usar un 'Future<DeliveryOrder>' y cuándo un 'Stream<GpsLocation>'?",
      "hints": [
        "Un Future representa un único valor (o error) que estará disponible en el futuro (ej: solicitar el resumen de una orden por HTTP GET).",
        "Un Stream representa una secuencia continua de múltiples valores a lo largo del tiempo (ej: la ubicación en vivo del repartidor cada 3 segundos o eventos de WebSocket).",
        "Un Future se completa y termina; un Stream permanece emitiendo eventos hasta que se cierra o cancela."
      ]
    },
    {
      "id": "stream-subscription-leak-prevention",
      "kind": "explain",
      "prompt": "¿Qué consecuencia grave tiene en una app móvil suscribirse a un Stream con 'stream.listen(...)' sin cancelar la suscripción (StreamSubscription.cancel()) cuando el usuario abandona la pantalla?",
      "hints": [
        "El stream seguirá emitiendo eventos en segundo plano hacia un callback que mantiene en memoria referencias a widgets destruidos.",
        "Esto produce una fuga de memoria (Memory Leak) severa.",
        "Si el callback intenta llamar a setState(), Flutter arrojará un error: 'setState() called after dispose()'."
      ]
    },
    {
      "id": "async-star-countdown-debug",
      "kind": "debug",
      "prompt": "Escribe un generador 'Stream<int> trackDeliveryEta(int startMinutes) async*' que descuente 1 minuto cada segundo hasta llegar a 0 emitiendo el valor con yield.",
      "hints": [
        "Usa un ciclo: 'for (int i = startMinutes; i >= 0; i--) { yield i; await Future.delayed(const Duration(seconds: 1)); }'.",
        "La palabra clave yield emite el dato inmediatamente hacia los oyentes del stream sin bloquear la ejecución.",
        "Esto permite que la UI móvil actualice el contador en tiempo real de forma fluida."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Asynchronous Programming",
      "url": "https://dart.dev/language/async",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Streams Tutorial",
      "url": "https://dart.dev/libraries/async/using-streams",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia de prioridad entre la cola de Microtasks y la cola de Eventos en el Event Loop de Dart?",
    "¿Qué diferencia existe entre un Single-Subscription Stream y un Broadcast Stream en Dart?",
    "¿Por qué el operador 'await' no bloquea el hilo principal de la interfaz de usuario en Flutter?",
    "¿Cómo ayuda el widget StreamBuilder o el StreamProvider de Riverpod a gestionar automáticamente el ciclo de vida de un Stream?"
  ]
}
---

## 1. El Event Loop de Dart: Sin Bloquear la Interfaz

Dart es un lenguaje de **un solo hilo de ejecución (*single-threaded*)**, lo que significa que no sufre problemas de bloqueos mutuos (*deadlocks*) ni carreras de datos concurrentes en memoria compartida.

Para no congelar la pantalla móvil a 60 fps (donde cada fotograma debe renderizarse en menos de 16 milisegundos), Dart utiliza un **Event Loop** compuesto por dos colas:
1. **Microtask Queue**: Tareas internas urgentes del framework. Tienen prioridad absoluta y se ejecutan antes de cualquier evento ordinario.
2. **Event Queue**: Peticiones de red, eventos táctiles del usuario, temporizadores (`Timer`) y lecturas de disco.

```
┌─────────────────────────────────────────────────────────────┐
│                       EVENT LOOP                            │
│  ¿Hay microtareas? ──SÍ──> Ejecutar siguiente microtarea    │
│         │ NO                                                │
│         ▼                                                   │
│  ¿Hay eventos en cola? ──SÍ──> Ejecutar evento (I/O, tap)   │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Futures: Promesas de un Único Resultado

Un `Future<T>` representa un valor que aún no está listo. Se resuelve de forma asíncrona mediante `async` y `await`:

```dart
Future<Map<String, dynamic>> fetchOrderDetails(String orderId) async {
  try {
    print('Iniciando descarga de orden $orderId...');
    // Simulamos latencia de red de 2 segundos sin congelar la app
    await Future.delayed(const Duration(seconds: 2));

    // Si todo va bien, retornamos los datos
    return {'id': orderId, 'status': 'DELIVERING', 'total': 189.50};
  } on TimeoutException catch (e) {
    print('La conexión con el servidor tardó demasiado: $e');
    rethrow;
  } catch (e) {
    print('Error inesperado: $e');
    throw Exception('No se pudo recuperar la orden');
  } finally {
    print('Operación asíncrona finalizada.');
  }
}
```

---

## 3. Streams: Flujos Continuos de Datos en Tiempo Real

Cuando un dato cambia repetidamente a lo largo del tiempo (como el sensor GPS del repartidor, un chat de soporte o una conexión WebSocket), un `Future` es insuficiente. Necesitas un `Stream<T>`.

### Generadores Asíncronos con `async*` y `yield`
Puedes crear tus propios flujos de eventos usando la sintaxis `async*`:

```dart
// Emite la cuenta regresiva de entrega minuto a minuto
Stream<int> trackDeliveryCountdown(int minutesRemaining) async* {
  for (int m = minutesRemaining; m >= 0; m--) {
    yield m; // Emite el valor al Stream
    await Future.delayed(const Duration(seconds: 1)); // Simulado en segundos para testing
  }
}

void main() async {
  final countdownStream = trackDeliveryCountdown(5);

  // Escuchar eventos reactivamente
  final subscription = countdownStream.listen(
    (minutes) {
      print('⏰ Minutos restantes para tu entrega: $minutes min');
    },
    onError: (err) => print('Error en el sensor: $err'),
    onDone: () => print('🎉 ¡El repartidor ha llegado a tu puerta!'),
  );

  // Toda suscripción debe cancelarse al destruir el widget:
  // subscription.cancel();
}
```

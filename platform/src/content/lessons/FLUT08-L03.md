---
{
  "id": "FLUT08-L03",
  "moduleId": "FLUT08",
  "order": 3,
  "method": "legacy",
  "slug": "optimizacion-con-select-autodispose-y-comparativa-con-bloc-cubit",
  "title": "Optimización con select, autoDispose y comparativa con BLoC/Cubit",
  "summary": "Optimiza el rendimiento visual filtrando reconstrucciones con ref.watch().select, libera memoria automáticamente con autoDispose y compara Riverpod frente al patrón BLoC/Cubit.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Optimización con select, autoDispose y comparativa con BLoC/Cubit.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT08-L02"
  ],
  "activities": [
    {
      "id": "flut08-l03-act01",
      "kind": "predict",
      "prompt": "Hacer que una insignia del carrito solo se reconstruya cuando la cantidad total de artículos cambie, ignorando cambios de precio o notas. Aplica .select() a ref.watch(cartNotifierProvider) para extraer únicamente el número entero de productos en el carrito.",
      "hints": [
        "final count = ref.watch(cartNotifierProvider.select((cart) => cart.length));",
        "select compara el valor retornado por la función con su valor anterior usando igualdad de Dart (==).",
        "Si el resultado de la función select no cambió, el widget no se reconstruye."
      ]
    },
    {
      "id": "flut08-l03-act02",
      "kind": "explain",
      "prompt": "Asegurar que las conexiones y timers de un pedido en seguimiento se destruyan en cuanto el usuario sale de la pantalla. Anota un proveedor con @riverpod (o autoDispose) y utiliza ref.onDispose para cancelar suscripciones activas.",
      "hints": [
        "ref.onDispose(() => channel.close());",
        "Por defecto con la anotación @riverpod los Notifiers y Providers son autoDispose.",
        "Si quieres mantener el estado en caché aunque no haya escuchadores, usa @Riverpod(keepAlive: true)."
      ]
    },
    {
      "id": "flut08-l03-act03",
      "kind": "debug",
      "prompt": "Identificar cuándo una empresa elige BLoC (basado en flujos de eventos) frente a Riverpod (basado en reactividad funcional). Elabora una matriz comparativa identificando curva de aprendizaje, boilerplate, pruebas unitarias y ecosistema empresarial.",
      "hints": [
        "BLoC utiliza Event -> Bloc -> State con StreamController.",
        "Cubit simplifica BLoC exponiendo métodos directos en lugar de eventos.",
        "Riverpod combina gestión de estado e inyección de dependencias reactiva sin necesidad de context."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Filtering rebuilds with select",
      "url": "https://riverpod.dev/docs/concepts/reading#using-select-to-filter-rebuilds",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "autoDispose modifier",
      "url": "https://riverpod.dev/docs/concepts/modifiers/auto_dispose",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "State management options overview",
      "url": "https://docs.flutter.dev/data-and-backend/state-mgmt/options",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué ref.watch().select es una de las optimizaciones más potentes para evitar caídas de FPS en interfaces densas?",
    "¿Cómo decide autoDispose en qué momento destruir un proveedor y liberar su memoria?",
    "¿Cuál es la diferencia conceptual entre la arquitectura orientada a eventos de BLoC y los Notifiers de Riverpod?",
    "¿En qué casos es indispensable usar @Riverpod(keepAlive: true) en lugar del comportamiento autoDispose por defecto?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut08-l03"
  }
}
---

# Optimización con select, autoDispose y comparativa con BLoC/Cubit

En aplicaciones móviles profesionales de reparto como Delivery Lab, una gestión de estado desordenada puede provocar dos fallas críticas:
1. **Pérdida de fluidez (Jank)**: Redibujar listas completas por un cambio minúsculo de texto en una tarjeta.
2. **Fugas de memoria (Memory Leaks)**: Mantener suscripciones a WebSockets de geolocalización abiertas indefinidamente tras abandonar la pantalla.

Riverpod ofrece herramientas avanzadas para solventar estos problemas con precisión quirúrgica.

---

## 1. Filtrado de reconstrucciones con `select`

Por defecto, si un widget ejecuta `ref.watch(userProfileProvider)`, ese widget se reconstruirá cada vez que **cualquier campo** de `UserProfile` cambie (nombre, avatar, saldo, historial, etc.).

¿Qué pasa si tienes un widget en la barra superior que **solo muestra el saldo en efectivo** del repartidor?

```dart
// ❌ INEFICIENTE: Se reconstruye si cambia el avatar o el nombre
class BalanceWidget extends ConsumerWidget {
  const BalanceWidget({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(userProfileProvider);
    return Text('\$${profile.cashBalance}');
  }
}
```

### La optimización con `select`
Mediante `.select()`, le indicas a Riverpod que extraiga un valor primitivo y compare el valor nuevo con el anterior utilizando igualdad `==`:

```dart
// ✅ ÓPTIMO: SOLO se reconstruye si cashBalance cambia de valor
class BalanceWidget extends ConsumerWidget {
  const BalanceWidget({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final double cashBalance = ref.watch(
      userProfileProvider.select((profile) => profile.cashBalance),
    );

    return Text(
      '\$${cashBalance.toStringAsFixed(2)}',
      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
    );
  }
}
```

Si el repartidor actualiza su foto de perfil o recibe un nuevo pedido asignado, `BalanceWidget` **no gasta un solo ciclo de CPU ni vuelve a llamar a su método `build`**.

---

## 2. Gestión automática de memoria con `autoDispose`

Cuando un repartidor abre la pantalla de rastreo de una orden en vivo, la app abre un WebSocket con el backend Quarkus para recibir coordenadas GPS cada 2 segundos.

Si el usuario presiona "Atrás" y sale de la pantalla:
- ¿Quién cierra el canal WebSocket?
- ¿Quién cancela el timer de actualización?

Con **`autoDispose`**, en el momento exacto en que el último widget deja de observar el proveedor, Riverpod destruye automáticamente el estado y ejecuta los callbacks de limpieza:

```dart
@riverpod
Stream<DriverCoordinates> liveTracking(LiveTrackingRef ref, String orderId) async* {
  // Abre conexión con el backend
  final socketClient = DeliverySocketClient(orderId: orderId);
  await socketClient.connect();

  // ref.onDispose se ejecuta cuando el usuario abandona la pantalla
  ref.onDispose(() {
    print('Cerrando socket de rastreo para la orden $orderId');
    socketClient.disconnect();
  });

  await for (final position in socketClient.stream) {
    yield position;
  }
}
```

### ¿Cuándo evitar `autoDispose`?
Si tienes datos globales que deben permanecer en memoria durante toda la sesión (como el token JWT de autenticación o los ajustes de idioma), desactiva `autoDispose`:

```dart
@Riverpod(keepAlive: true)
class AuthNotifier extends _$AuthNotifier {
  // Este estado nunca se destruirá automáticamente
}
```

---

## 3. Comparativa arquitectónica: Riverpod vs BLoC / Cubit

En el mercado laboral de Flutter, tanto **Riverpod** como **BLoC (Business Logic Component)** son los dos estándares dominantes en proyectos enterprise.

```
       BLoC (Event-Driven)                       Riverpod (Reactive Functional)
┌─────────────────────────────────┐           ┌──────────────────────────────────┐
│ Event -> [EventTransformer]     │           │ [ProviderScope]                  │
│       -> StreamController       │           │   Notifier (Methods)             │
│       -> State (Stream)         │           │   AsyncValue (when)              │
│       -> BlocBuilder / Consumer │           │   WidgetRef (watch / read)       │
└─────────────────────────────────┘           └──────────────────────────────────┘
```

| Criterio | Riverpod 3.x | BLoC / Cubit |
| :--- | :--- | :--- |
| **Paradigma** | Reactividad funcional y Dependency Injection | Programación reactiva basada en Streams y Eventos |
| **Boilerplate** | Mínimo (con `@riverpod` y generación de código) | Mayor en BLoC clásico (Events + States + Bloc) |
| **Acceso fuera de UI** | Nativo (no requiere `BuildContext`) | Requiere `BlocProvider` en el árbol o GetIt |
| **Manejo asíncrono** | `AsyncValue` tipado y exhaustivo | Estados manuales (`LoadingState`, `SuccessState`) |
| **Curva de aprendizaje** | Moderada | Más pronunciada con eventos y transformadores |
| **Trazabilidad** | Muy alta con `ProviderObserver` | Impecable con `BlocObserver` (auditoría de eventos) |
| **Caso de uso predilecto** | Startups, apps modernas de delivery y fintechs | Grandes corporaciones bancarias con arquitecturas rígidas |

Ambos patrones comparten los mismos principios fundamentales: **inmutabilidad, desacoplamiento absoluto de la UI y alta capacidad de pruebas automatizadas**.

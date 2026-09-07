---
{
  "id": "FLUT08-L02",
  "moduleId": "FLUT08",
  "order": 2,
  "method": "legacy",
  "slug": "riverpod-3-x-en-accion-providerscope-riverpod-consumerwidget-y-asyncvalue",
  "title": "Riverpod 3.x en acción: ProviderScope, @riverpod, ConsumerWidget y AsyncValue",
  "summary": "Adopta la arquitectura de estado reactiva de última generación con Riverpod: generación de código con anotaciones, consumo seguro mediante WidgetRef y manejo exhaustivo de estados asíncronos con AsyncValue.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Riverpod 3.x en acción: ProviderScope, @riverpod, ConsumerWidget y AsyncValue.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT08-L01"
  ],
  "activities": [
    {
      "id": "flut08-l02-act01",
      "kind": "predict",
      "prompt": "Inicializar el contenedor maestro de almacenamiento de estado de Riverpod en la raíz del árbol de widgets. Envuelve el widget DeliveryApp dentro de un ProviderScope en la función main().",
      "hints": [
        "runApp(const ProviderScope(child: DeliveryApp()));",
        "ProviderScope almacena el estado de todos los providers sin requerir BuildContext para existir.",
        "En pruebas unitarias puedes sobreescribir proveedores pasando overrides: [...] al ProviderScope."
      ]
    },
    {
      "id": "flut08-l02-act02",
      "kind": "explain",
      "prompt": "Crear un gestor de estado para el carrito de compras que exponga métodos mutadores inmutables. Escribe una clase CartNotifier anotada con @riverpod que extienda de _$CartNotifier con estado inicial List<CartItem> y un método addItem.",
      "hints": [
        "state = [...state, item];",
        "Nunca hagas state.add(item) porque mutar la lista existente no genera una nueva referencia y Riverpod no detectará el cambio.",
        "La macro/generador de código creará automáticamente cartNotifierProvider."
      ]
    },
    {
      "id": "flut08-l02-act03",
      "kind": "debug",
      "prompt": "Manejar de forma exhaustiva los tres estados de una llamada de red: carga, error con reintento y datos exitosos. Transforma un StatelessWidget en ConsumerWidget, observa un proveedor asíncrono con ref.watch y renderiza la UI usando asyncValue.when.",
      "hints": [
        "data: (orders) => ListView(...)",
        "loading: () => const Center(child: CircularProgressIndicator())",
        "error: (err, stack) => Center(child: Text('Error: $err'))"
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Getting started with Riverpod",
      "url": "https://riverpod.dev/docs/introduction/getting_started",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "NotifierProvider documentation",
      "url": "https://riverpod.dev/docs/providers/notifier_provider",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Reading a provider",
      "url": "https://riverpod.dev/docs/concepts/reading",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué Riverpod es llamado un 'framework de inyección de dependencias reactivo' y no solo un gestor de estado?",
    "¿Cuál es la diferencia de comportamiento entre ref.watch(provider) y ref.read(provider)?",
    "¿Cómo garantiza AsyncValue.when que el desarrollador nunca olvide manejar el estado de error o de carga?",
    "¿Por qué es obligatorio asignar una nueva instancia a state (inmutabilidad) para que Riverpod emita una notificación?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut08-l02"
  }
}
---

# Riverpod 3.x en acción: ProviderScope, @riverpod, ConsumerWidget y AsyncValue

**Riverpod** es la evolución moderna de Provider, rediseñado desde cero por Remi Rousselet para resolver todos los defectos históricos de la gestión de estado en Flutter:
- **Cero dependencia de `BuildContext`**: Los proveedores son globales y declarativos.
- **Seguridad en tiempo de compilación**: No más errores de `ProviderNotFoundException` en tiempo de ejecución.
- **Manejo asíncrono de primer nivel**: Con `AsyncValue`, el manejo de llamadas de red (carga, error y datos) es a prueba de balas.
- **Generación de código limpia con `@riverpod`**: Sintaxis moderna sin boilerplate repetitivo.

---

## 1. El punto de partida: `ProviderScope`

Todo proyecto que utilice Riverpod debe envolver su árbol de widgets en un `ProviderScope`. Este widget almacena el estado de todos los proveedores en un mapa interno desacoplado del motor de renderizado de Flutter:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

void main() {
  runApp(
    // ProviderScope es el contenedor universal de estado
    const ProviderScope(
      child: DeliveryApp(),
    ),
  );
}
```

---

## 2. Creando lógica de negocio con `@riverpod` y Notifiers

En Riverpod moderno (versiones 2.x y 3.x), la forma recomendada de declarar estado mutable es mediante clases **Notifier** y generación de código con `build_runner`.

### El Notifier del Carrito de Compras de Delivery Lab

```dart
// lib/features/cart/presentation/cart_notifier.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'cart_notifier.g.dart';

class CartItem {
  final String id;
  final String title;
  final double price;
  final int quantity;

  const CartItem({
    required this.id,
    required this.title,
    required this.price,
    this.quantity = 1,
  });

  CartItem copyWith({int? quantity}) {
    return CartItem(
      id: id,
      title: title,
      price: price,
      quantity: quantity ?? this.quantity,
    );
  }
}

@riverpod
class CartNotifier extends _$CartNotifier {
  @override
  List<CartItem> build() {
    // Estado inicial: lista vacía
    return [];
  }

  void addItem(CartItem newItem) {
    final existingIndex = state.indexWhere((item) => item.id == newItem.id);

    if (existingIndex >= 0) {
      // Incrementar cantidad inmutablemente
      state = [
        for (int i = 0; i < state.length; i++)
          if (i == existingIndex)
            state[i].copyWith(quantity: state[i].quantity + 1)
          else
            state[i],
      ];
    } else {
      // Agregar nuevo elemento creando una nueva lista
      state = [...state, newItem];
    }
  }

  void removeItem(String itemId) {
    state = state.where((item) => item.id != itemId).toList();
  }

  double get totalAmount =>
      state.fold(0.0, (sum, item) => sum + (item.price * item.quantity));
}
```

> **Regla de Oro de Riverpod**: ¡El estado es inmutable! Siempre que quieras actualizar la interfaz, debes asignar una **nueva instancia** a `state` (`state = ...`). Mutar propiedades internas como `state.add()` no notifica a los escuchadores.

---

## 3. Consumiendo el estado con `ConsumerWidget` y `WidgetRef`

Para que un widget escuche cambios en un proveedor, se reemplaza `StatelessWidget` por `ConsumerWidget`. El método `build` recibe un segundo argumento clave: `WidgetRef ref`.

```dart
class CartSummaryBar extends ConsumerWidget {
  const CartSummaryBar({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // 1. ref.watch suscribe este widget a cambios en el carrito
    final cartItems = ref.watch(cartNotifierProvider);
    final total = ref.watch(cartNotifierProvider.notifier).totalAmount;

    if (cartItems.isEmpty) {
      return const SizedBox.shrink(); // No mostrar nada si está vacío
    }

    return Container(
      padding: const EdgeInsets.all(16),
      color: Colors.deepOrange,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            '${cartItems.length} productos en el carrito',
            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
          ),
          Text(
            '\$${total.toStringAsFixed(2)}',
            style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }
}
```

### La diferencia crucial: `ref.watch` vs `ref.read`
- **`ref.watch(provider)`**: Se usa **dentro del método `build`**. Escucha el valor y redibuja el widget cuando el valor cambia.
- **`ref.read(provider.notifier)`**: Se usa **dentro de callbacks y funciones** (como `onPressed`). Obtiene una referencia puntual al método sin suscribir al widget a reconstrucciones innecesarias:

```dart
FilledButton(
  onPressed: () {
    // Correcto: ref.read dentro de eventos de usuario
    ref.read(cartNotifierProvider.notifier).addItem(selectedProduct);
  },
  child: const Text('Agregar'),
)
```

---

## 4. `AsyncValue`: Manejo exhaustivo de llamadas al backend

Cuando consultas pedidos a la API REST de Quarkus, el resultado es una operación asíncrona (`Future`). Riverpod transforma automáticamente los `FutureProvider` en objetos `AsyncValue<T>`, que representan un tipo suma con tres estados posibles:

```dart
@riverpod
Future<List<DeliveryOrder>> activeOrders(ActiveOrdersRef ref) async {
  final apiService = ref.watch(deliveryApiServiceProvider);
  return await apiService.fetchPendingOrders();
}

class OrdersListView extends ConsumerWidget {
  const OrdersListView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final AsyncValue<List<DeliveryOrder>> ordersAsync = ref.watch(activeOrdersProvider);

    // .when() exige manejar todos los estados de forma estricta
    return ordersAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, stackTrace) => Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('Error al cargar pedidos: $error'),
            const SizedBox(height: 8),
            ElevatedButton(
              onPressed: () => ref.refresh(activeOrdersProvider),
              child: const Text('Reintentar'),
            ),
          ],
        ),
      ),
      data: (orders) {
        if (orders.isEmpty) {
          return const Center(child: Text('No hay pedidos activos'));
        }
        return ListView.builder(
          itemCount: orders.length,
          itemBuilder: (context, i) => DeliveryOrderCard(
            order: orders[i],
            onTap: () {},
            onCallCustomer: () {},
          ),
        );
      },
    );
  }
}
```

Con este patrón, es imposible que tu aplicación sufra pantallas blancas o errores inesperados por no contemplar la carga o fallas de red.

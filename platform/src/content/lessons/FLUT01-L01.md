---
{
  "id": "FLUT01-L01",
  "moduleId": "FLUT01",
  "order": 1,
  "method": "legacy",
  "slug": "colecciones-avanzadas-list-map-set-en-dart",
  "title": "Colecciones en Dart: List, Map, Set y operadores funcionales",
  "summary": "Domina las estructuras de datos nativas de Dart: listas indexadas, mapas asociativos, conjuntos únicos, operadores spread (...), collection-if y métodos funcionales.",
  "estimatedMinutes": 30,
  "objectives": [
    "Manipular colecciones fuertemente tipadas: List<T>, Map<K, V> y Set<T>.",
    "Utilizar operadores spread (... y ...?) para fusionar colecciones de forma inmutable.",
    "Aplicar Collection-If y Collection-For para construir listas dinámicas declarativamente.",
    "Transformar colecciones con programación funcional usando .map(), .where(), .fold() y .toSet()."
  ],
  "prerequisites": [
    "FLUT00-L03"
  ],
  "activities": [
    {
      "id": "collection-if-flutter-ui",
      "kind": "predict",
      "prompt": "¿Cómo se utiliza 'Collection-If' dentro de una lista de Dart para agregar un widget 'CircularProgressIndicator()' únicamente cuando 'isLoading == true' sin usar métodos add() mutables?",
      "hints": [
        "En Dart puedes escribir: 'final widgets = [const Text('Mis Pedidos'), if (isLoading) const CircularProgressIndicator(), const Text('Fin')];'.",
        "Si isLoading es false, el widget de carga simplemente no se incluye en la lista resultante.",
        "Esta sintaxis es la base de cómo se construyen vistas dinámicas dentro de las listas de hijos de un Row o Column en Flutter."
      ]
    },
    {
      "id": "set-vs-list-duplicates",
      "kind": "explain",
      "prompt": "En una app de reparto, tienes una lista con 500 identificadores de sucursales con elementos duplicados. ¿Cómo eliminas los duplicados en 1 línea de código usando 'toSet()' y cuál es la diferencia fundamental entre List y Set?",
      "hints": [
        "Una List mantiene el orden indexado y permite elementos duplicados infinitamente.",
        "Un Set garantiza unicidad matemática absoluta: no admite elementos duplicados y su búsqueda contiene una complejidad O(1).",
        "Para limpiar la lista en una sola línea: 'final uniqueIds = rawIds.toSet().toList();'."
      ]
    },
    {
      "id": "functional-stream-pipeline",
      "kind": "debug",
      "prompt": "Dada una lista de pedidos 'final orders = [150.0, 45.0, 320.0, 80.0];', utiliza '.where()' y '.map()' para filtrar los pedidos mayores a $100 y aplicarles un 10% de descuento.",
      "hints": [
        "Filtra con where: '.where((price) => price > 100.0)'.",
        "Transforma con map: '.map((price) => price * 0.90)'.",
        "Convierte a lista evaluada: '.toList()'. Resultado: [135.0, 288.0]."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Collections Guide",
      "url": "https://dart.dev/language/collections",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Iterable Class API",
      "url": "https://dart.dev/guides/language/effective-dart/usage#iterables",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia entre el operador spread simple (...) y el operador spread consciente de nulos (...?)?",
    "¿Por qué los métodos funcionales como '.map()' o '.where()' retornan un Iterable perezoso (lazy) en lugar de una List inmediatamente?",
    "¿Cómo permite el método '.fold()' o '.reduce()' sumar todos los valores numéricos de un carrito de compras en una sola línea?",
    "¿Por qué en Dart las llaves de un Map<String, dynamic> se utilizan universalmente como representación de objetos JSON?"
  ]
}
---

## 1. Las Tres Grandes Colecciones de Dart

Cualquier aplicación de entregas interactúa constantemente con grupos de datos: listas de restaurantes, carritos de compras y catálogos.

```dart
void main() {
  // 1. List: Colección ordenada e indexada por enteros (0, 1, 2...)
  List<String> deliverySteps = ['Recibido', 'En cocina', 'En ruta', 'Entregado'];
  print('Primer paso: ${deliverySteps[0]}'); // Recibido

  // 2. Set: Colección no ordenada de elementos ÚNICOS (sin duplicados)
  Set<String> activeCouriers = {'Carlos', 'Elena', 'Carlos'}; // 'Carlos' solo se guarda 1 vez
  print('Repartidores únicos: ${activeCouriers.length}'); // 2

  // 3. Map: Colección asociativa de pares clave-valor (Key-Value)
  Map<String, dynamic> deliveryDetails = {
    'orderId': 'ORD-501',
    'customer': 'Mateo Ruiz',
    'total': 185.50,
    'isDelivered': false,
  };
  print('Cliente: ${deliveryDetails['customer']}');
}
```

---

## 2. Superpoderes Declarativos: Spread, Collection-If y Collection-For

Dart posee características de sintaxis diseñadas específicamente para construir árboles de interfaces móviles sin código imperativo feo:

### Operador Spread (`...` y `...?`)
Permite descomprimir los elementos de una colección dentro de otra:

```dart
List<String> breakfastMenu = ['Chilaquiles', 'Café'];
List<String> lunchMenu = ['Tacos', 'Sopa'];

// Combina ambas listas de forma inmutable
List<String> allDayMenu = ['Agua', ...breakfastMenu, ...lunchMenu];

List<String>? optionalItems; // Es null
// Spread consciente de nulos (...?) no lanza error si la lista es null
List<String> finalMenu = [...allDayMenu, ...?optionalItems];
```

### Collection-If y Collection-For
Permite incluir elementos condicionalmente o en bucle **dentro de la misma declaración literal**:

```dart
bool isHoliday = true;
List<String> availableSauces = ['Verde', 'Roja'];

List<String> promotionalMenu = [
  'Orden de Tacos',
  // Solo se agrega si es día festivo
  if (isHoliday) 'Refresco Gratis',
  // Itera y formatea las salsas directamente en la lista
  for (final sauce in availableSauces) 'Salsa $sauce extra',
];
```

---

## 3. Métodos Funcionales de Transformación

Nunca uses bucles `for` manuales cuando puedas expresar la intención limpiamente:

```dart
void main() {
  final cartPrices = [120.0, 350.0, 45.0, 500.0, 80.0];

  // 1. where: Filtra elementos que cumplan una condición booleana
  final expensiveItems = cartPrices.where((price) => price >= 100.0);

  // 2. map: Transforma cada elemento en otro valor
  final formattedPrices = expensiveItems.map((p) => '\$${p.toStringAsFixed(2)}');

  // 3. fold: Reduce toda la lista a un único valor acumulado (suma total)
  final double subtotal = cartPrices.fold(0.0, (acc, price) => acc + price);

  print('Subtotal acumulado: \$$subtotal');
  print('Artículos destacados: ${formattedPrices.toList()}');
}
```

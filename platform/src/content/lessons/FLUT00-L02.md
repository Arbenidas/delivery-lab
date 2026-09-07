---
{
  "id": "FLUT00-L02",
  "moduleId": "FLUT00",
  "order": 2,
  "method": "legacy",
  "slug": "operadores-y-estructuras-de-control-en-dart",
  "title": "Operadores y control de flujo en Dart",
  "summary": "Aprende a tomar decisiones en código: operadores aritméticos y lógicos, condicionales if/else, switch moderno con expresiones de Dart 3 y bucles for/while.",
  "estimatedMinutes": 30,
  "objectives": [
    "Utilizar operadores aritméticos (+, -, *, /, ~/ división entera, %) y operadores de asignación compuesta.",
    "Evaluar expresiones booleanas con operadores de igualdad (==, !=) y operadores lógicos (&&, ||, !).",
    "Controlar el flujo de ejecución mediante bifurcaciones if / else if / else y el operador ternario (? :).",
    "Dominar las nuevas switch expressions de Dart 3 y bucles for, for-in y while para iterar datos."
  ],
  "prerequisites": [
    "FLUT00-L01"
  ],
  "activities": [
    {
      "id": "integer-division-operator",
      "kind": "predict",
      "prompt": "¿Cuál es la diferencia entre el operador de división tradicional '/' y el operador de división truncada '~/' en Dart si divides '7 / 2' vs '7 ~/ 2'?",
      "hints": [
        "El operador '/' siempre retorna un número de tipo double con decimales (3.5).",
        "El operador '~/' descarta los decimales y retorna el cociente entero de tipo int (3).",
        "Es ideal para calcular páginas completas o paquetes de reparto indivisibles sin requerir conversiones manuales."
      ]
    },
    {
      "id": "switch-expression-dart3",
      "kind": "explain",
      "prompt": "Explica la ventaja de las nuevas 'switch expressions' de Dart 3 frente a las sentencias switch tradicionales con 'case' y 'break'.",
      "hints": [
        "Una switch expression produce un valor directamente y puede asignarse a una variable: 'final msg = switch (status) { ... };'.",
        "Es exhaustiva por diseño: si olvidas contemplar un estado posible de un enum, el compilador genera un error antes de ejecutar.",
        "Elimina por completo el código repetitivo de 'case:', 'break;' y el riesgo de que el flujo caiga accidentalmente al siguiente caso."
      ]
    },
    {
      "id": "loop-break-continue-debug",
      "kind": "debug",
      "prompt": "Escribe un bucle 'for-in' que itere una lista de distancias de reparto en kilómetros: salta las distancias menores a 1 km con 'continue' y detén el bucle si encuentras una distancia mayor a 25 km con 'break'.",
      "hints": [
        "Usa: 'for (final km in distances) { if (km < 1.0) continue; if (km > 25.0) break; print(\"Reparto válido: $km km\"); }'.",
        "'continue' salta inmediatamente a la siguiente iteración; 'break' aborta el ciclo de forma definitiva.",
        "Esto previene iterar elementos innecesarios optimizando el tiempo de cómputo del móvil."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Control Flow Statements",
      "url": "https://dart.dev/language/control-flow",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Operators Guide",
      "url": "https://dart.dev/language/operators",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué en Dart no existe la coerción implícita de tipos (truthy/falsy de JS) y las condiciones de un 'if' deben ser estrictamente de tipo bool?",
    "¿Cómo ayuda el operador ternario 'condicion ? valorSiVerdadero : valorSiFalso' a escribir código declarativo conciso dentro de la UI de Flutter?",
    "¿Qué significa que una switch expression en Dart 3 sea exhaustiva cuando se utiliza con enums?",
    "¿Cuál es la diferencia de rendimiento entre un bucle 'for (var i = 0; i < n; i++)' tradicional y un bucle 'for (final item in list)'?"
  ]
}
---

## 1. Operadores en Dart

Para construir algoritmos de reparto (calcular tiempos estimados de llegada, aplicar descuentos o sumar subtotales), Dart incluye operadores aritméticos y lógicos de alta precisión.

### Operadores Aritméticos
```dart
void main() {
  double subtotal = 200.0;
  double deliveryFee = 35.0;

  double total = subtotal + deliveryFee; // Suma
  int orderCount = 7 ~/ 2;              // División entera truncada: resultado 3 (tipo int)
  int remainingItems = 7 % 2;           // Módulo (residuo): 1

  print('Total: \$$total | Paquetes completos: $orderCount | Sobrante: $remainingItems');
}
```

---

## 2. Condicionales: `if`, `else if` y `else`

En Dart **no existen valores *"truthy"* o *"falsy"*** como en JavaScript o Python. La condición de un `if` **debe evaluar estrictamente a un booleano `bool`**:

```dart
double distanceKm = 4.5;
bool isVipCustomer = true;

if (distanceKm <= 2.0 || isVipCustomer) {
  print('🛵 Envío gratuito asignado.');
} else if (distanceKm <= 10.0) {
  print('🛵 Tarifa estándar de envío: \$30.00');
} else {
  print('⚠️ Distancia fuera del radio de entrega estándar.');
}
```

### El Operador Ternario
Ideal para decisiones binarias directas:

```dart
String deliveryBadge = isVipCustomer ? 'Cliente VIP' : 'Cliente Regular';
```

---

## 3. Switch Expressions: La Revolución de Dart 3

El clásico `switch` con `case` y `break` quedó atrás. Dart 3 introdujo **Switch Expressions**, que convierten la estructura de control en una **expresión que retorna un valor directamente**:

```dart
enum DeliveryStatus { pending, inKitchen, onTheWay, completed, cancelled }

String getStatusMessage(DeliveryStatus status) {
  // Switch exhaustivo: si agregas un nuevo estado al enum y no lo contemplas aquí, Dart no compilará
  return switch (status) {
    DeliveryStatus.pending => 'Esperando confirmación del restaurante',
    DeliveryStatus.inKitchen => 'El chef está preparando tus alimentos',
    DeliveryStatus.onTheWay => 'El repartidor está en camino',
    DeliveryStatus.completed => '¡Buen provecho! Pedido entregado',
    DeliveryStatus.cancelled => 'El pedido fue cancelado',
  };
}
```

---

## 4. Bucles e Iteraciones: `for`, `for-in` y `while`

Para procesar múltiples elementos (como la lista de productos de una orden):

```dart
void main() {
  final itemPrices = [45.0, 120.0, 35.50, 80.0];

  // 1. for-in: La forma más limpia y legible
  double total = 0;
  for (final price in itemPrices) {
    total += price;
  }
  print('Suma total del carrito: \$$total');

  // 2. while: Ejecuta mientras la condición sea verdadera
  int attempts = 0;
  while (attempts < 3) {
    attempts++;
    print('Intento de conexión #$attempts...');
  }
}
```

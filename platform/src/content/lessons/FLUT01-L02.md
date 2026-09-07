---
{
  "id": "FLUT01-L02",
  "moduleId": "FLUT01",
  "order": 2,
  "method": "legacy",
  "slug": "clases-objetos-y-encapsulamiento-en-dart",
  "title": "Clases, objetos y encapsulamiento en Dart",
  "summary": "Aprende el modelo de objetos de Dart desde sus bases: atributos privados con guion bajo (_), constructores generativos, nombrados, constantes y constructores fábrica (factory).",
  "estimatedMinutes": 35,
  "objectives": [
    "Diseñar clases con atributos finales, métodos y encapsulamiento a nivel de biblioteca mediante el prefijo guion bajo (_).",
    "Dominar constructores generativos con inicializadores automáticos (this.campo).",
    "Implementar constructores nombrados para proporcionar múltiples formas de instanciación clara.",
    "Utilizar constructores factory para deserialización JSON y control de instancias únicas."
  ],
  "prerequisites": [
    "FLUT01-L01"
  ],
  "activities": [
    {
      "id": "private-underscore-library-scope",
      "kind": "predict",
      "prompt": "En Dart no existen palabras reservadas como 'private', 'protected' o 'public'. Si nombras una variable '_apiKey', ¿cuál es su alcance de privacidad exacto?",
      "hints": [
        "El prefijo guion bajo (_) hace que un identificador sea privado a nivel de BIBLIOTECA o ARCHIVO (library-private), no a nivel exclusivo de clase.",
        "Cualquier otra clase que viva en el mismo archivo .dart puede acceder a '_apiKey'.",
        "Cualquier archivo externo que importe este módulo NO podrá ver ni modificar '_apiKey'."
      ]
    },
    {
      "id": "const-constructor-requirements",
      "kind": "explain",
      "prompt": "¿Cuáles son los dos requisitos obligatorios para que una clase en Dart pueda tener un constructor constante 'const DeliveryLocation(...)'?",
      "hints": [
        "1. Todos los campos de la clase deben ser inmutables, declarados estrictamente con 'final'.",
        "2. El constructor debe declararse con el prefijo 'const' y no puede tener un cuerpo ejecutable tradicional { ... } con lógica imperativa.",
        "Esto permite que los objetos de esa clase se almacenen en memoria compartida permanente."
      ]
    },
    {
      "id": "fromjson-factory-debug",
      "kind": "debug",
      "prompt": "Escribe una clase 'MenuItem' con campos 'final String id', 'final String name' y 'final double price' que incluya un constructor 'factory MenuItem.fromJson(Map<String, dynamic> json)'.",
      "hints": [
        "Constructor: 'const MenuItem({required this.id, required this.name, required this.price});'.",
        "Factory: 'factory MenuItem.fromJson(Map<String, dynamic> json) => MenuItem(id: json['id'] as String, name: json['name'] as String, price: (json['price'] as num).toDouble());'.",
        "El casteo seguro con '(json['price'] as num).toDouble()' previene errores si el backend envía el número como entero."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Classes and Constructors",
      "url": "https://dart.dev/language/classes",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Constructors in Depth",
      "url": "https://dart.dev/language/constructors",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué en Dart los getters y setters se definen con las palabras reservadas 'get' y 'set' en lugar de métodos 'getProp()' tradicionales?",
    "¿Cómo permite una lista de inicialización de constructor (separada por dos puntos :) validar reglas antes de que el objeto termine de construirse?",
    "¿Cuál es la diferencia fundamental entre un constructor generativo ordinario y un constructor 'factory' en cuanto a la asignación de memoria?",
    "¿Por qué es una buena práctica en Flutter que casi todos los modelos de datos sean clases inmutables con campos 'final'?"
  ]
}
---

## 1. Clases y Objetos en Dart

Una clase es una plantilla que define las propiedades (estado) y los métodos (comportamiento) de una entidad de nuestro dominio.

```dart
class DeliveryLocation {
  // Campos finales inmutables
  final double latitude;
  final double longitude;
  final String address;

  // Constructor generativo con asignación directa this.campo
  const DeliveryLocation({
    required this.latitude,
    required this.longitude,
    required this.address,
  });

  // Método de la clase
  void printCoordinates() {
    print('📍 $address: [$latitude, $longitude]');
  }
}
```

---

## 2. Encapsulamiento: Privacidad por Archivo (`_`)

En Dart no existen palabras clave como `private` o `public`.  
Para hacer que un atributo, método o clase sea **privado**, simplemente lo prefijamos con un **guion bajo (`_`)**:

```dart
class PaymentAccount {
  final String accountHolder;
  // Atributo privado: ningún código fuera de este archivo .dart puede acceder a él
  double _balance = 0.0;

  PaymentAccount(this.accountHolder, double initialBalance) {
    if (initialBalance >= 0) {
      _balance = initialBalance;
    }
  }

  // Getter público para consultar el saldo de forma segura
  double get balance => _balance;

  // Método público con validación de negocio
  bool withdraw(double amount) {
    if (amount > 0 && amount <= _balance) {
      _balance -= amount;
      return true;
    }
    return false;
  }
}
```

---

## 3. Tipos de Constructores en Dart

Dart destaca por su rica variedad de constructores:

### 1. Constructores Nombrados
Permiten expresar con claridad diferentes intenciones de instanciación:

```dart
class CustomerOrder {
  final String orderId;
  final double amount;
  final bool isPriority;

  // Constructor base
  CustomerOrder({required this.orderId, required this.amount, this.isPriority = false});

  // Constructor nombrado: crea una orden prioritaria con un recargo de $50
  CustomerOrder.vip({required String orderId, required double baseAmount})
      : orderId = orderId,
        amount = baseAmount + 50.0,
        isPriority = true;
}
```

### 2. Constructores Factory
A diferencia de un constructor normal, un `factory` puede retornar una instancia existente desde una caché o retornar una subclase:

```dart
class OrderItem {
  final String id;
  final String name;
  final double unitPrice;

  const OrderItem._internal({required this.id, required this.name, required this.unitPrice});

  // El estándar de la industria para deserializar respuestas de APIs JSON
  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem._internal(
      id: json['id'] as String,
      name: json['name'] as String,
      unitPrice: (json['price'] as num).toDouble(),
    );
  }
}
```

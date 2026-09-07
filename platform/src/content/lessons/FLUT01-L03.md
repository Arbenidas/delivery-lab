---
{
  "id": "FLUT01-L03",
  "moduleId": "FLUT01",
  "order": 3,
  "method": "legacy",
  "slug": "herencia-polimorfismo-interfaces-y-mixins-en-dart",
  "title": "Herencia, interfaces implícitas y Mixins en Dart",
  "summary": "Domina la jerarquía de POO en Dart: reutilización con extends, polimorfismo con @override, clases abstractas, interfaces implícitas y composición con Mixins.",
  "estimatedMinutes": 35,
  "objectives": [
    "Estructurar jerarquías de herencia usando la palabra clave extends e invocar a la superclase con super.",
    "Implementar polimorfismo sobreescribiendo métodos con la anotación @override.",
    "Comprender que en Dart toda clase define implícitamente una interfaz y puede implementarse con implements.",
    "Reutilizar lógica transversalmente entre clases no emparentadas utilizando mixin, with y la cláusula on."
  ],
  "prerequisites": [
    "FLUT01-L02"
  ],
  "activities": [
    {
      "id": "extends-vs-implements-contrast",
      "kind": "predict",
      "prompt": "Tienes una clase abstracta 'abstract class DeliveryVehicle'. ¿Cuál es la diferencia exacta entre 'class Motorcycle extends DeliveryVehicle' y 'class Motorcycle implements DeliveryVehicle'?",
      "hints": [
        "'extends' hereda el código, métodos concretos y campos definidos en la clase padre DeliveryVehicle.",
        "'implements' trata a la clase padre como una interfaz pura: estás obligado a reimplementar absolutamente todos los métodos y getters desde cero sin heredar nada.",
        "En Flutter usamos 'implements' fundamentalmente para crear mocks en pruebas unitarias."
      ]
    },
    {
      "id": "mixin-on-restriction",
      "kind": "explain",
      "prompt": "¿Cómo funciona la cláusula 'on' en un Mixin ('mixin DeliveryTracker on State<MyWidget>') y por qué restringe su uso?",
      "hints": [
        "La cláusula 'on' le indica a Dart que el Mixin solo puede aplicarse sobre clases que hereden de ese tipo específico.",
        "Le permite al código del Mixin acceder a propiedades y métodos de la superclase (como context, setState o widget en Flutter).",
        "Si intentas aplicar ese mixin en una clase ordinaria que no extienda de State, el compilador generará un error."
      ]
    },
    {
      "id": "polymorphism-dispatch-debug",
      "kind": "debug",
      "prompt": "Escribe una lista 'List<DeliveryVehicle> vehicles' que contenga instancias de 'Bicycle' (velocidad máxima 20 km/h) y 'Drone' (velocidad máxima 60 km/h) y llama a un método polimórfico 'calculateDeliveryTime(double km)'.",
      "hints": [
        "Define la clase base abstracta: 'abstract class DeliveryVehicle { double calculateDeliveryTime(double km); }'.",
        "En Bicycle: '@override double calculateDeliveryTime(double km) => (km / 20) * 60;'.",
        "En Drone: '@override double calculateDeliveryTime(double km) => (km / 60) * 60;'. Gracias al polimorfismo, el bucle procesa ambos vehículos de forma uniforme."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Inheritance and Extending Classes",
      "url": "https://dart.dev/language/extend",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Mixins Specification",
      "url": "https://dart.dev/language/mixins",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué Dart eligió herencia simple con Mixins en lugar de herencia múltiple de clases para evitar el problema del diamante?",
    "¿Qué beneficios ofrece la anotación @override al renombrar o refactorizar métodos en una superclase?",
    "¿Cómo permite el polimorfismo que una función acepte cualquier subtipo de una clase base sin acoplarse a clases concretas?",
    "¿Cómo se utiliza el mixin 'WidgetsBindingObserver' en Flutter para escuchar cuando la app pasa a segundo plano o vuelve al primer plano?"
  ]
}
---

## 1. Herencia y Polimorfismo

La herencia permite crear clases especializadas a partir de una clase base existente, compartiendo comportamiento y estado:

```dart
// Clase base o superclase
abstract class DeliveryVehicle {
  final String identifier;
  final double averageSpeedKmH;

  DeliveryVehicle({required this.identifier, required this.averageSpeedKmH});

  // Método abstracto: cada subclase está obligada a definir su propia fórmula
  double estimateMinutes(double distanceKm);
}

// Subclase 1: Motocicleta
class Motorbike extends DeliveryVehicle {
  Motorbike(String id) : super(identifier: id, averageSpeedKmH: 45.0);

  @override
  double estimateMinutes(double distanceKm) {
    // Cálculo considerando tráfico urbano ligero (+5 minutos)
    return (distanceKm / averageSpeedKmH * 60) + 5;
  }
}

// Subclase 2: Bicicleta
class Bicycle extends DeliveryVehicle {
  Bicycle(String id) : super(identifier: id, averageSpeedKmH: 18.0);

  @override
  double estimateMinutes(double distanceKm) {
    return (distanceKm / averageSpeedKmH * 60);
  }
}
```

Gracias al **polimorfismo**, un sistema de reparto puede calcular los tiempos de una flota completa sin saber qué vehículo exacto es cada uno:

```dart
void printFleetEstimates(List<DeliveryVehicle> fleet, double distance) {
  for (final vehicle in fleet) {
    print('${vehicle.identifier}: ${vehicle.estimateMinutes(distance).toStringAsFixed(1)} min');
  }
}
```

---

## 2. Interfaces Implícitas

En Dart, **toda clase define implícitamente una interfaz**.  
Si usas `implements`, la clase debe implementar todos los métodos y getters sin heredar código:

```dart
abstract class OrderDataSource {
  Future<Map<String, dynamic>> getOrder(String id);
}

// Implementación real
class RemoteOrderDataSource implements OrderDataSource {
  @override
  Future<Map<String, dynamic>> getOrder(String id) async {
    // Conexión HTTP real
    return {'id': id, 'status': 'OK'};
  }
}

// Mock para pruebas unitarias instantáneas sin conexión a red
class MockOrderDataSource implements OrderDataSource {
  @override
  Future<Map<String, dynamic>> getOrder(String id) async {
    return {'id': id, 'status': 'MOCK'};
  }
}
```

---

## 3. Composición con Mixins

Los **Mixins** permiten inyectar funcionalidades compartidas en múltiples clases sin forzarlas a pertenecer a la misma jerarquía de herencia:

```dart
mixin GpsTrackable {
  double currentLat = 0.0;
  double currentLng = 0.0;

  void setLocation(double lat, double lng) {
    currentLat = lat;
    currentLng = lng;
    print('🛰️ Telemetría GPS: [$currentLat, $currentLng]');
  }
}

// Ni el repartidor ni el camión comparten padre, pero ambos usan GpsTrackable
class CourierHuman with GpsTrackable {
  final String name;
  CourierHuman(this.name);
}

class HeavyTruck extends DeliveryVehicle with GpsTrackable {
  HeavyTruck(String id) : super(identifier: id, averageSpeedKmH: 30.0);

  @override
  double estimateMinutes(double distanceKm) => (distanceKm / averageSpeedKmH * 60) + 15;
}
```

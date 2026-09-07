---
{
  "id": "FLUT02-L01",
  "moduleId": "FLUT02",
  "order": 1,
  "method": "legacy",
  "slug": "sound-null-safety-records-y-patterns-en-dart-3",
  "title": "Sound Null Safety estricto, Records y Patterns en Dart 3",
  "summary": "Protege tus aplicaciones móviles contra crashes: Sound Null Safety estricto (?, !, late), operadores coalescentes, tuplas Records y Pattern Matching.",
  "estimatedMinutes": 30,
  "objectives": [
    "Diferenciar tipos no anulables por defecto de tipos anulables mediante el operador ?.",
    "Comprender el peligro del operador bang (!) y reemplazarlo por operadores coalescentes seguros (??, ??=).",
    "Utilizar late con inicialización perezosa de forma controlada.",
    "Aplicar Records y Pattern Matching para destructurar tuplas y manejar respuestas complejas de APIs."
  ],
  "prerequisites": [
    "FLUT01-L03"
  ],
  "activities": [
    {
      "id": "null-safety-safety-check",
      "kind": "predict",
      "prompt": "Si declaras 'String? deliveryNotes;' y luego intentas llamar a 'deliveryNotes.length' sin verificar si es nulo, ¿qué ocurre en Dart 3 en tiempo de compilación?",
      "hints": [
        "En Dart 3 con Sound Null Safety, el compilador prohíbe invocar métodos directamente sobre tipos anulables String?.",
        "Genera un error en tiempo de compilación: 'The property length cannot be unconditionally accessed because the receiver can be null'.",
        "Debes usar navegación segura (deliveryNotes?.length) o una comprobación con if (deliveryNotes != null) antes de acceder."
      ]
    },
    {
      "id": "bang-operator-crash-risk",
      "kind": "explain",
      "prompt": "¿Por qué los desarrolladores móviles experimentados consideran el operador bang (!) un antipatrón grave cuando se procesan datos de una API externa?",
      "hints": [
        "El operador ! le dice al compilador: 'Confía en mí ciegamente, esta variable jamás será null'.",
        "Si el servidor backend omite el campo o lo devuelve nulo, Dart lanza una excepción 'Null check operator used on a null value' en tiempo de ejecución, cerrando la app en las manos del cliente.",
        "La solución profesional es usar valores por defecto (?? 'Sin notas') o validar con pattern matching."
      ]
    },
    {
      "id": "records-destructuring-dart3",
      "kind": "debug",
      "prompt": "Escribe una función en Dart 3 que devuelva las coordenadas de entrega (double lat, double lng, {String address}) usando Records y destructure el resultado.",
      "hints": [
        "En Dart 3 la firma es: '(double, double, {String address}) getCoordinates() => (19.4326, -99.1332, address: 'Zócalo CDMX');'.",
        "Para destructurar puedes escribir: 'final (lat, lng, address: dir) = getCoordinates();'.",
        "Esto evita crear clases DTO innecesarias para retornar múltiples valores agrupados."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Null Safety Documentation",
      "url": "https://dart.dev/null-safety",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Records and Patterns",
      "url": "https://dart.dev/language/records",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué significa que Dart cuente con 'Sound Null Safety' a nivel de compilador y máquina virtual?",
    "¿Cuándo es técnicamente justificado usar la palabra clave late en lugar de un tipo anulable con ?",
    "¿Cómo mejora el rendimiento del código el hecho de que el compilador sepa que una variable jamás contendrá null?",
    "¿Cómo simplifica Pattern Matching en Dart 3 el manejo de respuestas de éxito y error en APIs?"
  ]
}
---

## 1. Sound Null Safety: El Fin del NullPointerException

En el desarrollo de aplicaciones móviles, el error más común y destructivo ha sido siempre intentar acceder a una propiedad sobre una referencia `null`.

Dart 3 implementa **Sound Null Safety** (seguridad nula garantizada):
* **Tipos NO anulables por defecto**: Una variable `String customerAddress` **jamás** puede contener `null`. El compilador rechaza cualquier intento de asignación nula.
* **Tipos anulables explícitos (`?`)**: Solo las variables marcadas con `?` pueden ser `null`:
  ```dart
  String customerName = 'Carla Morales'; // Nunca puede ser null
  String? deliveryInstructions;          // Puede ser String o puede ser null
  ```

---

## 2. Operadores Seguros para Manejar Nulos

```dart
// 1. Acceso condicional seguro (?.)
int? notesLength = deliveryInstructions?.length;

// 2. Coalescencia nula (??) - Proporciona un respaldo
String instructions = deliveryInstructions ?? 'Sin instrucciones adicionales';

// 3. Asignación con coalescencia (??=) - Asigna solo si es null
deliveryInstructions ??= 'Dejar en recepción';

// 4. Aserción forzada (!) - ¡PELIGRO! Si es null, la app colapsa
// int len = deliveryInstructions!.length; // Evitar con datos de red
```

---

## 3. Records y Pattern Matching en Dart 3

Dart 3 permite retornar múltiples valores tipados sin declarar clases de un solo uso:

```dart
// Definición de una tupla tipada (Record)
(double lat, double lng, {String zoneName}) getDestinationCoordinates(String orderId) {
  return (19.4326, -99.1332, zoneName: 'Polanco');
}

void main() {
  // Destructuración directa
  final (lat, lng, zoneName: zone) = getDestinationCoordinates('ORD-901');
  print('Destino en $zone: lat $lat, lng $lng');

  // Pattern Matching con switch expressions
  final status = 'IN_TRANSIT';
  final message = switch (status) {
    'PENDING' => 'Esperando repartidor',
    'IN_TRANSIT' => 'Repartidor en camino',
    'DELIVERED' => 'Entregado con éxito',
    _ => 'Estado no reconocido',
  };
  print(message);
}
```

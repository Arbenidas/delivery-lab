---
{
  "id": "FLUT02-L02",
  "moduleId": "FLUT02",
  "order": 2,
  "method": "legacy",
  "slug": "generics-extensions-y-paquetes-pub-dev-en-dart",
  "title": "Generics, Extension Methods y el ecosistema pub.dev",
  "summary": "Escribe código altamente reutilizable y limpio: tipos genéricos <T>, extensiones sobre clases existentes (extension on String) y gestión de librerías con pubspec.yaml y pub.dev.",
  "estimatedMinutes": 35,
  "objectives": [
    "Diseñar clases y métodos genéricos con <T> para garantizar seguridad de tipos sin duplicar código.",
    "Extender las capacidades de clases existentes del SDK (String, DateTime, BuildContext) mediante Extension Methods.",
    "Gestionar dependencias en pubspec.yaml entendiendo versionamiento semántico (SemVer) con caret (^).",
    "Auditar y seleccionar paquetes de alta calidad en pub.dev basándose en popularidad, compatibilidad y soporte de plataforma."
  ],
  "prerequisites": [
    "FLUT02-L01"
  ],
  "activities": [
    {
      "id": "generic-result-wrapper",
      "kind": "predict",
      "prompt": "¿Por qué un wrapper genérico 'class ApiResponse<T>' es superior a usar 'class ApiResponse' con un campo 'Object? data' o 'dynamic data'?",
      "hints": [
        "Con genericidad <T>, el compilador sabe exactamente qué tipo de objeto vive dentro de response.data (por ejemplo, DeliveryOrder o List<Product>).",
        "Elimina por completo la necesidad de hacer casteos manuales propensos a errores como '(response.data as DeliveryOrder)'.",
        "Si intentas acceder a una propiedad inexistente de T, el compilador lo detecta de inmediato."
      ]
    },
    {
      "id": "extension-on-string-currency",
      "kind": "explain",
      "prompt": "Explica la utilidad de definir 'extension CurrencyFormatting on double { String toCurrency() => \"USD ${toStringAsFixed(2)}\"; }' en un proyecto de Flutter.",
      "hints": [
        "Permite invocar 'orderTotal.toCurrency()' directamente sobre cualquier número double como si fuera un método nativo del lenguaje.",
        "Centraliza la regla de formato de moneda en un solo lugar del código en vez de repetir fórmulas a lo largo de 50 pantallas.",
        "Mantiene el código limpio y legible sin ensuciar la clase con wrappers innecesarios."
      ]
    },
    {
      "id": "pubspec-semver-caret",
      "kind": "debug",
      "prompt": "En tu archivo pubspec.yaml tienes la dependencia 'dio: ^5.4.0'. Si ejecutas 'flutter pub upgrade', ¿cuál es la versión máxima a la que se actualizará automáticamente y por qué no subirá a la 6.0.0?",
      "hints": [
        "El operador caret (^) permite actualizar a cualquier versión compatible con SemVer que no introduzca cambios incompatibles (breaking changes).",
        "Permite parches y versiones menores (>=5.4.0 <6.0.0).",
        "Bloquea la versión 6.0.0 porque un cambio en el número mayor indica rotura de compatibilidad que podría romper tu código."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Generics Guide",
      "url": "https://dart.dev/language/generics",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Extension Methods",
      "url": "https://dart.dev/language/extension-methods",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué significa la restricción genérica '<T extends Object>' o '<T extends num>' en Dart?",
    "¿Por qué los Extension Methods son una alternativa más elegante y mantenible que las clases utilitarias estáticas (como 'StringUtils.capitalize()')?",
    "¿Cuál es el rol del archivo 'pubspec.lock' y por qué debe versionarse en Git para asegurar builds reproducibles en el equipo?",
    "¿Qué métricas de pub.dev (Pub Points, Likes, Popularity) debes revisar antes de adoptar una librería de terceros en producción?"
  ]
}
---

## 1. Tipos Genéricos (`Generics`)

Los tipos genéricos permiten parametrizar el tipo de datos que maneja una clase o función, garantizando **seguridad en tiempo de compilación sin duplicar código**:

```dart
// Un contenedor genérico para respuestas de red
class ApiResponse<T> {
  final T? data;
  final String? errorMessage;
  final bool isSuccess;

  const ApiResponse.success(this.data)
      : isSuccess = true,
        errorMessage = null;

  const ApiResponse.error(this.errorMessage)
      : isSuccess = false,
        data = null;
}

void main() {
  // ApiResponse fuertemente tipada con una orden
  final orderResponse = ApiResponse<String>.success('ORD-991');
  if (orderResponse.isSuccess) {
    // Dart sabe que orderResponse.data es exactamente un String
    print('Orden creada con ID: ${orderResponse.data?.toUpperCase()}');
  }
}
```

---

## 2. Extension Methods: Nuevos Poderes a Clases Existentes

¿Alguna vez deseaste que la clase `DateTime` de Dart tuviera un método `.isToday()`, o que `double` tuviera `.toPrice()`? Con **Extension Methods** puedes agregárselo sin necesidad de heredar ni modificar el código fuente original:

```dart
// Extensión sobre números de punto flotante
extension CurrencyFormatter on double {
  String toPriceFormat() {
    return '\$${toStringAsFixed(2)} MXN';
  }
}

// Extensión sobre cadenas de texto
extension StringValidation on String {
  bool get isValidEmail {
    return contains('@') && contains('.');
  }
}

void main() {
  double total = 189.5;
  print(total.toPriceFormat()); // $189.50 MXN

  String userEmail = 'contacto@deliverylab.dev';
  print('¿Email válido?: ${userEmail.isValidEmail}'); // true
}
```

---

## 3. El Ecosistema `pubspec.yaml` y `pub.dev`

El corazón de cualquier proyecto Flutter es el archivo **`pubspec.yaml`**. Es el gestor de paquetes de Dart:

```yaml
name: delivery_tracker
description: Aplicación móvil de entregas en tiempo real.
version: 1.0.0+1

environment:
  sdk: '^3.5.0'

dependencies:
  flutter:
    sdk: flutter
  # Librerías externas desde pub.dev
  dio: ^5.4.3+1             # Cliente HTTP
  flutter_riverpod: ^2.5.1  # Gestión de estado
  go_router: ^14.2.0        # Navegación declarativa

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0     # Reglas de estilo oficiales
```

### Reglas de Versionamiento Semántico (`^` Caret)
* `^5.4.3` significa: **"Cualquier versión mayor o igual a 5.4.3, pero menor a 6.0.0"**.
* Protege a la aplicación de cambios que rompan la compatibilidad (*breaking changes*).
* El comando `flutter pub get` descarga las dependencias y genera el archivo **`pubspec.lock`**, que congela las versiones exactas para garantizar que todos los desarrolladores del equipo compilen con los mismos paquetes.

---
{
  "id": "FLUT00-L03",
  "moduleId": "FLUT00",
  "order": 3,
  "method": "legacy",
  "slug": "funciones-parametros-closures-y-excepciones-en-dart",
  "title": "Funciones, parámetros nombrados, closures y excepciones",
  "summary": "Estructura lógica modular: parámetros requeridos y nombrados, funciones de primera clase, funciones anónimas, closures y manejo seguro de errores con try/catch/finally.",
  "estimatedMinutes": 30,
  "objectives": [
    "Declarar funciones puras con tipos de retorno explícitos y sintaxis flecha (=>).",
    "Dominar los parámetros nombrados con llaves {required tipo nombre} que son la base de la sintaxis de todos los widgets de Flutter.",
    "Utilizar funciones como ciudadanos de primera clase (first-class citizens), funciones anónimas y closures con ámbito léxico.",
    "Implementar control de excepciones robusto usando bloques try, catch, on (para excepciones específicas) y finally."
  ],
  "prerequisites": [
    "FLUT00-L02"
  ],
  "activities": [
    {
      "id": "named-parameters-in-flutter",
      "kind": "predict",
      "prompt": "¿Por qué Flutter adoptó casi exclusivamente parámetros nombrados '{required String title, VoidCallback? onPressed}' en lugar de parámetros posicionales '(String title, VoidCallback? onPressed)' para sus widgets?",
      "hints": [
        "Un widget como Container o Text tiene entre 10 y 30 propiedades posibles de configuración.",
        "Con parámetros posicionales tendrías que recordar el orden exacto de 20 argumentos y pasar 'null' a los que no uses: 'Container(null, null, null, Colors.red, null)'.",
        "Con parámetros nombrados el orden no importa, el código es auto-documentado y 'required' garantiza que no olvides los datos obligatorios."
      ]
    },
    {
      "id": "on-specific-exception-catch",
      "kind": "explain",
      "prompt": "¿Cuál es la diferencia entre usar 'catch (e)' genérico y 'on FormatException catch (e)' en Dart?",
      "hints": [
        "'catch (e)' atrapa absolutamente cualquier error, ocultando bugs inesperados del código.",
        "'on TipoExcepcion' permite capturar específicamente el error esperado (por ejemplo, si el usuario escribió letras en un campo numérico con FormatException) para darle una respuesta adecuada.",
        "Permite encadenar múltiples cláusulas: on SocketException, on FormatException y finalmente un catch genérico."
      ]
    },
    {
      "id": "closure-discount-calculator",
      "kind": "debug",
      "prompt": "Escribe una función de orden superior 'Function(double) makeDiscountCalculator(double percentage)' que retorne un closure capaz de calcular el precio final con ese descuento aplicado.",
      "hints": [
        "Firma: 'double Function(double) makeDiscountCalculator(double percentage) => (double price) => price * (1 - percentage / 100);'.",
        "El closure 'recuerda' el valor de 'percentage' gracias al ámbito léxico de Dart.",
        "Uso: 'final blackFriday = makeDiscountCalculator(20); print(blackFriday(100.0)); // Imprime 80.0'."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Functions Guide",
      "url": "https://dart.dev/language/functions",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Error Handling and Exceptions",
      "url": "https://dart.dev/language/error-handling",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué significa que en Dart las funciones sean 'ciudadanos de primera clase' (*first-class citizens*)?",
    "¿Cómo evita la palabra clave 'required' dentro de parámetros nombrados que se envíen valores nulos accidentales en tiempo de compilación?",
    "¿Bajo qué circunstancias se debe re-lanzar una excepción utilizando la palabra clave 'rethrow' dentro de un bloque catch?",
    "¿Por qué el bloque 'finally' se ejecuta SIEMPRE, sin importar si ocurrió una excepción o si la función retornó anticipadamente?"
  ]
}
---

## 1. Funciones en Dart: La Base de Flutter

En Flutter, construir interfaces consiste esencialmente en componer funciones y constructores. Comprender los tipos de parámetros de Dart es obligatorio.

### Parámetros Posicionales vs Nombrados

```dart
// 1. Parámetros Posicionales: El orden importa estrictamente
double calculateDistance(double lat1, double lng1, double lat2, double lng2) {
  return (lat1 - lat2).abs() + (lng1 - lng2).abs();
}

// 2. Parámetros Nombrados (Estándar de Flutter): Se encierran entre llaves {}
// El orden no importa y el código es 100% autodocumentado
double calculateDeliveryPrice({
  required double baseRate,
  required double distanceKm,
  double discount = 0.0, // Parámetro opcional con valor por defecto
  bool isExpress = false,
}) {
  double price = baseRate + (distanceKm * 5.0) - discount;
  if (isExpress) price += 25.0;
  return price;
}

void main() {
  // Invocación clara y legible:
  final price = calculateDeliveryPrice(
    distanceKm: 4.2,
    baseRate: 30.0,
    isExpress: true,
  );
  print('Costo de envío: \$$price');
}
```

---

## 2. Sintaxis Flecha (`=>`)

Cuando una función consta de una sola línea de código o retorna una sola expresión:

```dart
// Equivalente conciso:
bool isValidOrderTotal(double total) => total >= 50.0;
```

---

## 3. Funciones de Primera Clase y Closures

En Dart, las funciones son objetos: puedes guardarlas en variables, pasarlas como argumentos a otras funciones y retornarlas:

```dart
// Una función que retorna otra función (Closure)
double Function(double) createTaxCalculator(double taxRate) {
  // La función interna "recuerda" taxRate en su entorno léxico
  return (double amount) => amount * (1 + taxRate);
}

void main() {
  final calculateMexicoTax = createTaxCalculator(0.16); // 16% IVA
  print('Total con impuestos: \$${calculateMexicoTax(200.0)}'); // 232.0
}
```

---

## 4. Manejo Robusto de Excepciones: `try`, `catch`, `on`, `finally`

Las aplicaciones móviles nunca deben cerrarse inesperadamente (*crash*). Gestionamos fallos con captura de tipos específicos:

```dart
double parseTipAmount(String userInput) {
  try {
    // Si el usuario escribe "veinte pesos" en lugar de "20.0"
    double tip = double.parse(userInput);
    if (tip < 0) throw ArgumentError('La propina no puede ser negativa');
    return tip;
  } on FormatException catch (e) {
    // Captura específicamente errores de texto no numérico
    print('⚠️ Formato de número inválido: ${e.message}');
    return 0.0; // Valor seguro de respaldo
  } on ArgumentError catch (e) {
    // Captura específicamente errores de reglas de negocio
    print('⚠️ Regla de negocio violada: ${e.message}');
    return 0.0;
  } catch (e, stackTrace) {
    // Captura cualquier otro error no previsto
    print('💥 Error imprevisto: $e');
    print('Pila de llamadas: $stackTrace');
    rethrow; // Propaga el error si es crítico
  } finally {
    // Se ejecuta SIEMPRE (para cerrar archivos o conexiones)
    print('Operación de validación de propina finalizada.');
  }
}
```

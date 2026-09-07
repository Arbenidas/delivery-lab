---
{
  "id": "FLUT00-L01",
  "moduleId": "FLUT00",
  "order": 1,
  "method": "legacy",
  "slug": "variables-tipos-primitivos-y-constantes-en-dart",
  "title": "Variables, tipos primitivos y constantes en Dart",
  "summary": "Inicia desde cero en Dart: aprende cómo la máquina virtual maneja la memoria, tipos primitivos (int, double, String, bool) y diferencias entre var, final y const.",
  "estimatedMinutes": 25,
  "objectives": [
    "Declarar variables utilizando tipos estáticos explícitos e inferencia automática con var.",
    "Dominar los cuatro tipos primitivos fundamentales: int, double (num), String y bool.",
    "Diferenciar de forma inequívoca la inmutabilidad en tiempo de ejecución (final) de la inmutabilidad en tiempo de compilación (const).",
    "Comprender la interpolación de cadenas ($variable y ${expresion}) y buenas prácticas de nomenclatura."
  ],
  "prerequisites": [],
  "activities": [
    {
      "id": "dart-var-vs-final",
      "kind": "predict",
      "prompt": "Si declaras 'var deliveryFee = 35.50;' y luego intentas ejecutar 'deliveryFee = \"Gratis\";', ¿qué ocurre en Dart y por qué a diferencia de JavaScript?",
      "hints": [
        "Dart es un lenguaje con tipado estático sound. Aunque uses 'var', el compilador infiere el tipo exacto (double) en la primera asignación.",
        "Intentar asignarle un String genera un error en tiempo de compilación: 'A value of type String can't be assigned to a variable of type double'.",
        "En JavaScript el tipo mutaría dinámicamente; en Dart el tipo inferido queda sellado para siempre protegiendo la app de errores."
      ]
    },
    {
      "id": "final-vs-const-memory",
      "kind": "explain",
      "prompt": "¿Cuál es la diferencia fundamental entre 'final DateTime now = DateTime.now();' y 'const double taxRate = 0.16;' y por qué 'const DateTime now = DateTime.now();' no compila?",
      "hints": [
        "'final' se inicializa una sola vez cuando el código se ejecuta en tiempo de ejecución (runtime); es ideal para datos dinámicos como fechas o respuestas de red.",
        "'const' se resuelve en tiempo de compilación (compile-time); el valor debe ser conocido con certeza antes de ejecutar el programa.",
        "DateTime.now() solo se conoce cuando el usuario corre la app; por eso no puede ser const."
      ]
    },
    {
      "id": "string-interpolation-challenge",
      "kind": "debug",
      "prompt": "Escribe una expresión de String en Dart que calcule e imprima el total a pagar sumando 'subtotal + deliveryFee' con formato de dos decimales usando interpolación.",
      "hints": [
        "Usa '${...}' para evaluar expresiones complejas dentro de un texto.",
        "Ejemplo: 'print(\"Total a pagar: USD ${(subtotal + deliveryFee).toStringAsFixed(2)}\");'.",
        "Recuerda que en Dart para imprimir el símbolo de dólar literal puedes usar '\\\\$'."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Dart Language Tour: Variables and Built-in Types",
      "url": "https://dart.dev/language/variables",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Dart Types System",
      "url": "https://dart.dev/language/type-system",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué en Dart todo valor (incluso un número entero como 42) es un objeto que hereda de la clase Object?",
    "¿Cuál es el beneficio de rendimiento que ofrece el uso de 'const' en Flutter al evitar recrear objetos idénticos en memoria?",
    "¿Qué diferencia existe entre el tipo genérico num y sus subtipos concretos int y double?",
    "¿Por qué se considera una mala práctica en Dart abusar del tipo dynamic en lugar de tipos específicos o genéricos?"
  ]
}
---

## 1. Bienvenido a Dart: El Lenguaje detrás de Flutter

Dart es un lenguaje moderno diseñado por Google con un objetivo muy claro: **construir interfaces de usuario ultrarrápidas y seguras en cualquier plataforma** (Android, iOS, Web, Desktop).

A diferencia de lenguajes como JavaScript (débilmente tipado) o Python (interpretado), Dart cuenta con un **sistema de tipos estático y sólido (*sound type system*)**:
* Detecta el 90% de los errores tipográficos y de lógica en tiempo de compilación antes de que toques un simulador.
* Se compila AOT (*Ahead-of-Time*) a código máquina nativo ARM64/x86 para un rendimiento móvil brutal de 60/120 fps.

---

## 2. Variables y Tipos Primitivos

En Dart, **todo lo que puedes colocar en una variable es un objeto**. Los tipos primitivos esenciales son:

```dart
void main() {
  // 1. Enteros (int): Números sin punto decimal
  int deliveryId = 1042;

  // 2. Decimales (double): Números de punto flotante de 64 bits
  double orderTotal = 249.99;

  // 3. Cadenas de texto (String): Secuencias UTF-16
  String customerName = 'Ana Belén';

  // 4. Booleanos (bool): Valores lógicos puros (true o false)
  bool isDelivered = false;

  print('Orden #$deliveryId para $customerName - Total: \$$orderTotal');
}
```

---

## 3. Inferencia de Tipos: `var`

No necesitas escribir el tipo explícito en cada línea. La palabra clave `var` le indica al compilador que **deduzca el tipo automáticamente** a partir del valor inicial:

```dart
var storeName = 'Pizzería Napoli'; // El compilador infiere String
// storeName = 120; // ❌ ERROR DE COMPILACIÓN: No puedes asignar un int a un String
```

---

## 4. Inmutabilidad: `final` vs `const`

Escribir software robusto requiere minimizar el estado mutable. Dart proporciona dos herramientas cruciales:

### `final`: Inmutable en Tiempo de Ejecución (*Runtime*)
La variable solo puede asignarse **una sola vez**. Su valor puede provenir de una llamada al backend, un cálculo dinámico o la hora actual:

```dart
final DateTime orderTimestamp = DateTime.now(); // Se calcula al ejecutarse la app
// orderTimestamp = DateTime.now(); // ❌ ERROR: Variable final no puede ser reasignada
```

### `const`: Inmutable en Tiempo de Compilación (*Compile-time*)
El valor debe ser una constante absoluta conocida antes de que el programa arranque. Dart coloca los objetos `const` en una tabla de memoria canónica compartida:

```dart
const double standardTax = 0.16; // 16% de IVA fijo
const String appVersion = '1.0.0';
```

> [!TIP]
> En Flutter verás `const` repetido en casi todos los widgets (`const Text('Hola')`). Esto le permite al motor gráfico reutilizar exactamente el mismo objeto en memoria RAM cada vez que la pantalla se redibuja, ahorrando batería y CPU.

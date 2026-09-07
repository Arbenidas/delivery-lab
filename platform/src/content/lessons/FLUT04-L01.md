---
{
  "id": "FLUT04-L01",
  "moduleId": "FLUT04",
  "order": 1,
  "method": "legacy",
  "slug": "stateless-vs-stateful-y-ciclo-de-vida-del-estado",
  "title": "Stateless vs Stateful y el ciclo de vida del Estado",
  "summary": "Comprende la regla fundamental 'Todo es un widget', las diferencias entre StatelessWidget y StatefulWidget y el ciclo de vida completo de State (initState, build, dispose).",
  "estimatedMinutes": 30,
  "objectives": [
    "Diferenciar widgets inmutables sin estado (StatelessWidget) de widgets dinámicos con estado mutable (StatefulWidget).",
    "Comprender la separación arquitectónica entre la clase StatefulWidget inmutable y su clase State compañera mutable.",
    "Dominar cada fase del ciclo de vida de State: initState(), didChangeDependencies(), build(), didUpdateWidget() y dispose().",
    "Invocar setState() correctamente para notificar al framework que redibuje el widget sin provocar ciclos infinitos."
  ],
  "prerequisites": [
    "FLUT03-L03"
  ],
  "activities": [
    {
      "id": "stateless-vs-stateful-decision",
      "kind": "predict",
      "prompt": "En una app de reparto, tienes un componente que muestra las estrellas de calificación de un restaurante (4.8 ★) que nunca cambia durante la sesión, y otro componente con un botón '+' y '-' para seleccionar la cantidad de refrescos. ¿Qué tipo de widget corresponde a cada uno?",
      "hints": [
        "Las estrellas de calificación son estáticas y solo reciben datos por constructor: debe ser un StatelessWidget inmutable.",
        "El selector de cantidad modifica un número en memoria y necesita redibujarse en tiempo real ante los toques del usuario: requiere un StatefulWidget.",
        "Regla de oro: Diseña siempre como StatelessWidget por defecto; solo escala a StatefulWidget si el widget almacena estado que muta."
      ]
    },
    {
      "id": "initstate-http-forbidden",
      "kind": "explain",
      "prompt": "¿Por qué es un grave error de diseño e ineficiencia colocar una llamada a una API HTTP o la creación de un AnimationController dentro del método build() en lugar de initState()?",
      "hints": [
        "El método build() se invoca decenas de veces: cada vez que el usuario rota el teléfono, cambia el tema claro/oscuro o se llama a setState().",
        "Si colocas la llamada de red en build(), la app disparará cientos de peticiones duplicadas hacia el backend de Quarkus, saturando el servidor y la batería.",
        "initState() se ejecuta exactamente UNA sola vez cuando el widget se inserta en el árbol de la interfaz."
      ]
    },
    {
      "id": "dispose-clean-leak-debug",
      "kind": "debug",
      "prompt": "Escribe el método 'dispose()' para un StatefulWidget que tiene un 'late final TextEditingController _addressController;' y un 'Timer? _gpsTimer;' para prevenir fugas de memoria (memory leaks).",
      "hints": [
        "Usa: '@override void dispose() { _addressController.dispose(); _gpsTimer?.cancel(); super.dispose(); }'.",
        "Si no liberas el controlador y el temporizador, seguirán consumiendo memoria RAM del teléfono indefinidamente.",
        "Siempre debes llamar a 'super.dispose()' al final del método."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter StatefulWidget Lifecycle",
      "url": "https://docs.flutter.dev/ui/interactivity",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter Widgets Introduction",
      "url": "https://docs.flutter.dev/ui/widgets",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué en Flutter la clase StatefulWidget es inmutable con campos 'final', mientras que el estado mutable se delega a una clase 'State' separada?",
    "¿Qué ocurre si intentas invocar 'setState()' después de que el método 'dispose()' ya ha sido ejecutado?",
    "¿Cómo ayuda la propiedad booleana 'mounted' a verificar si un widget sigue vivo en pantalla antes de invocar 'setState()' tras una operación asíncrona?",
    "¿Por qué jamás se debe ejecutar código asíncrono pesado directamente dentro del método 'build()' de un widget?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut04-l01"
  }
}
---

## 1. La Filosofía de Flutter: "En Flutter todo es un Widget"

A diferencia de la web (donde tienes etiquetas HTML para contenido, CSS para estilos y JS para lógica), en Flutter **todo es un widget**:
* Un texto es un widget (`Text`).
* Un color es una propiedad de un widget (`Container`).
* Un margen o espaciado es un widget (`Padding`).
* Un layout es un widget (`Row`, `Column`).
* Una animación o detector de toques es un widget (`GestureDetector`).

---

## 2. StatelessWidget: Interfaz Inmutable

Un `StatelessWidget` recibe datos a través de su constructor y los presenta en su método `build()`. Si los datos externos cambian, el widget se descarta y se reemplaza por uno nuevo:

```dart
class DeliveryBadge extends StatelessWidget {
  final String status;
  final Color badgeColor;

  const DeliveryBadge({
    super.key,
    required this.status,
    this.badgeColor = Colors.green,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: badgeColor.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Text(
        status,
        style: TextStyle(color: badgeColor, fontWeight: FontWeight.bold),
      ),
    );
  }
}
```

---

## 3. StatefulWidget y el Ciclo de Vida de `State`

Cuando un widget necesita recordar datos que mutan a lo largo del tiempo (un cronómetro, un contador de productos o un formulario), se divide en dos clases:
1. **`StatefulWidget`**: La configuración inmutable.
2. **`State<T>`**: La instancia persistente en memoria que gestiona el estado y el ciclo de vida:

```dart
class ItemCounter extends StatefulWidget {
  final int initialCount;
  const ItemCounter({super.key, this.initialCount = 1});

  @override
  State<ItemCounter> createState() => _ItemCounterState();
}

class _ItemCounterState extends State<ItemCounter> {
  late int count;

  // 1. initState: Se ejecuta EXACTAMENTE UNA VEZ cuando el widget entra en pantalla
  @override
  void initState() {
    super.initState();
    count = widget.initialCount; // Inicialización de variables
  }

  void _increment() {
    // setState le avisa al motor de Flutter que marque este widget como "dirty" para redibujar
    setState(() {
      count++;
    });
  }

  // 2. build: Se ejecuta cada vez que cambia el estado. Debe ser rápido y libre de lógica pesada
  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          icon: const Icon(Icons.remove_circle_outline),
          onPressed: () => setState(() => count > 1 ? count-- : null),
        ),
        Text('$count', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        IconButton(
          icon: const Icon(Icons.add_circle_outline),
          onPressed: _increment,
        ),
      ],
    );
  }

  // 3. dispose: Se ejecuta cuando el widget se destruye permanentemente de la pantalla
  @override
  void dispose() {
    // Aquí se cancelan timers, animaciones o controladores para evitar fugas de memoria
    super.dispose();
  }
}
```

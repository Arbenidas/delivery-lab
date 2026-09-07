---
{
  "id": "FLUT06-L02",
  "moduleId": "FLUT06",
  "order": 2,
  "method": "legacy",
  "slug": "formularios-interactivos-y-validaciones-form-textformfield-texteditingcontroller-y-globalkey",
  "title": "Formularios interactivos y validaciones: Form, TextFormField, TextEditingController y GlobalKey",
  "summary": "Construye formularios móviles robustos con gestión de controladores de texto, ciclo de vida de memoria, claves globales y validadores síncronos.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Formularios interactivos y validaciones: Form, TextFormField, TextEditingController y GlobalKey.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT06-L01"
  ],
  "activities": [
    {
      "id": "flut06-l02-act01",
      "kind": "predict",
      "prompt": "Disparar la validación de todos los campos de un formulario de inicio de sesión al presionar un botón. Declara una variable final _formKey = GlobalKey<FormState>() y en el onPressed de un botón ejecuta _formKey.currentState!.validate().",
      "hints": [
        "final _formKey = GlobalKey<FormState>();",
        "Form(key: _formKey, child: ...)",
        "if (_formKey.currentState!.validate()) { /* enviar a backend */ }"
      ]
    },
    {
      "id": "flut06-l02-act02",
      "kind": "explain",
      "prompt": "Validar que el correo ingresado no esté vacío y contenga un formato válido antes de procesar el pedido. Configura la propiedad validator en un TextFormField verificando que el valor no sea nulo, tenga más de 5 caracteres y contenga un caracter '@'.",
      "hints": [
        "if (value == null || value.trim().isEmpty) return 'El correo es obligatorio';",
        "if (!value.contains('@') || !value.contains('.')) return 'Formato de correo inválido';",
        "Devuelve null cuando el valor cumple todas las condiciones."
      ]
    },
    {
      "id": "flut06-l02-act03",
      "kind": "debug",
      "prompt": "Prevenir fugas de memoria (memory leaks) liberando el controlador en el método dispose de un StatefulWidget. Instancia un TextEditingController en el initState o declaración de clase y llama a controller.dispose() dentro del método dispose() del State.",
      "hints": [
        "@override void dispose() { _addressController.dispose(); super.dispose(); }",
        "Siempre llama a super.dispose() al final del método dispose.",
        "Olvidar llamar a dispose() en un TextEditingController mantiene referencias vivas a listeners de texto en memoria."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Build a form with validation",
      "url": "https://docs.flutter.dev/cookbook/forms/validation",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Handle changes to a text field",
      "url": "https://docs.flutter.dev/cookbook/forms/text-field-changes",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "TextFormField class documentation",
      "url": "https://api.flutter.dev/flutter/material/TextFormField-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué función cumple GlobalKey<FormState> y por qué no es recomendable usar GlobalKeys de forma indiscriminada?",
    "¿Cuál es la diferencia entre TextField y TextFormField en la arquitectura de Flutter?",
    "¿Por qué es obligatorio invocar controller.dispose() en el ciclo de vida del State?",
    "¿Cómo permite el callback onSaved recolectar todos los datos de un formulario de forma declarativa?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut06-l02"
  }
}
---

# Formularios interactivos y validaciones: Form, TextFormField, TextEditingController y GlobalKey

En una plataforma de entrega bajo demanda como Delivery Lab, la captura de datos del usuario debe ser impecable: registro de direcciones de entrega, credenciales de inicio de sesión para el repartidor, instrucciones especiales para la cocina y números de contacto.

Flutter proporciona una arquitectura de formularios desacoplada y reactiva basada en cuatro pilares:
1. `Form`: El contenedor orquestador de estado de formulario.
2. `GlobalKey<FormState>`: El identificador único que permite interactuar con el formulario desde cualquier parte del árbol.
3. `TextFormField`: El widget visual de entrada con capacidad de validación y guardado.
4. `TextEditingController`: El canal de control imperativo del contenido textual del cursor y selección.

---

## 1. `TextField` vs `TextFormField`

- **`TextField`**: Es el widget elemental de entrada de texto. No tiene noción de validación automática ni pertenencia a un formulario.
- **`TextFormField`**: Es un envoltorio (`FormField<String>`) alrededor de un `TextField`. Se suscribe automáticamente al widget ancestro `Form`, reaccionando a llamadas globales de `validate()`, `save()` y `reset()`.

---

## 2. Anatomía de un formulario robusto

A continuación se muestra el patrón de producción para el formulario de actualización de dirección de entrega de Delivery Lab:

```dart
import 'package:flutter/material.dart';

class EditDeliveryAddressForm extends StatefulWidget {
  const EditDeliveryAddressForm({super.key});

  @override
  State<EditDeliveryAddressForm> createState() => _EditDeliveryAddressFormState();
}

class _EditDeliveryAddressFormState extends State<EditDeliveryAddressForm> {
  // 1. Clave global para acceder al FormState
  final _formKey = GlobalKey<FormState>();

  // 2. Controladores para leer y modificar el texto
  late final TextEditingController _streetController;
  late final TextEditingController _notesController;

  @override
  void initState() {
    super.initState();
    _streetController = TextEditingController();
    _notesController = TextEditingController();
  }

  // 3. OBLIGATORIO: Liberar recursos para evitar Memory Leaks
  @override
  void dispose() {
    _streetController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  void _submitForm() {
    // currentState!.validate() ejecuta los validadores de TODOS los TextFormField hijos
    if (_formKey.currentState!.validate()) {
      final street = _streetController.text.trim();
      final notes = _notesController.text.trim();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Guardando dirección: $street'),
          backgroundColor: Colors.green,
        ),
      );

      // Aquí invocarías tu cliente Dio o caso de uso de Riverpod
    }
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextFormField(
            controller: _streetController,
            decoration: const InputDecoration(
              labelText: 'Calle y número exterior',
              prefixIcon: Icon(Icons.home_outlined),
              border: OutlineInputBorder(),
            ),
            keyboardType: TextInputType.streetAddress,
            validator: (value) {
              if (value == null || value.trim().isEmpty) {
                return 'La calle y número son obligatorios';
              }
              if (value.trim().length < 5) {
                return 'Ingresa una dirección más descriptiva';
              }
              return null; // Validación superada
            },
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: _notesController,
            decoration: const InputDecoration(
              labelText: 'Instrucciones para el repartidor (opcional)',
              prefixIcon: Icon(Icons.note_alt_outlined),
              border: OutlineInputBorder(),
              hintText: 'Ej. Timbre 4B, dejar en recepción',
            ),
            maxLines: 3,
            validator: (value) {
              if (value != null && value.length > 200) {
                return 'El comentario no puede superar los 200 caracteres';
              }
              return null;
            },
          ),
          const SizedBox(height: 24),
          FilledButton.icon(
            onPressed: _submitForm,
            icon: const Icon(Icons.check),
            label: const Text('Confirmar Dirección'),
          ),
        ],
      ),
    );
  }
}
```

---

## 3. ¿Por qué `dispose()` es innegociable?

`TextEditingController` hereda de `ChangeNotifier`. Cuando un usuario escribe una tecla, el sistema operativo notifica al framework y el controlador emite un evento a todos sus escuchadores (`listeners`).

Si sales de la pantalla de formulario sin invocar `controller.dispose()`:
- El controlador permanece registrado en memoria.
- El recolector de basura de Dart (Garbage Collector) **no puede** liberar el widget ni su estado asociado.
- Al entrar y salir 10 veces de la pantalla de edición, tendrás 10 controladores huérfanos acumulando megabytes de memoria y consumiendo ciclos de CPU innecesarios.

---

## 4. Validación en tiempo real vs Validación al enviar

Por defecto, `TextFormField` solo valida cuando se llama a `_formKey.currentState!.validate()`.

Si deseas que un campo muestre retroalimentación inmediata tan pronto el usuario comete un error, utiliza la propiedad `autovalidateMode`:

```dart
TextFormField(
  controller: _phoneController,
  // Valida en tiempo real después de que el usuario interactúa por primera vez
  autovalidateMode: AutovalidateMode.onUserInteraction,
  decoration: const InputDecoration(
    labelText: 'Teléfono móvil',
    prefixText: '+52 ',
  ),
  keyboardType: TextInputType.phone,
  validator: (value) {
    if (value == null || value.length != 10) {
      return 'Debe contener exactamente 10 dígitos';
    }
    return null;
  },
)
```

Con este patrón, la entrada de datos en Delivery Lab es consistente, predecible y a prueba de errores de usuario.

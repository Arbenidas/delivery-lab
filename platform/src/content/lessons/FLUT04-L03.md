---
{
  "id": "FLUT04-L03",
  "moduleId": "FLUT04",
  "order": 3,
  "method": "legacy",
  "slug": "widgets-fundamentales-texto-botones-imagenes-e-iconos",
  "title": "Widgets fundamentales: texto, botones, imágenes e iconos",
  "summary": "Aprende el catálogo de componentes esenciales de Material 3: estilizado con Text y TextStyle, familias de botones modernos, renderizado de iconos e imágenes locales y remotas.",
  "estimatedMinutes": 35,
  "objectives": [
    "Formatear cadenas de texto complejas con Text, TextStyle, TextOverflow y RichText / TextSpan.",
    "Diferenciar la familia de botones de Material 3: FilledButton (acción primaria), ElevatedButton (elevado), OutlinedButton (secundario) e IconButton.",
    "Cargar iconos vectoriales nativos con Icon y paquetes de iconos Material.",
    "Renderizar imágenes locales optimizadas con Image.asset() e imágenes remotas con Image.network() manejando estados de carga y error."
  ],
  "prerequisites": [
    "FLUT04-L02"
  ],
  "activities": [
    {
      "id": "material3-buttons-hierarchy",
      "kind": "predict",
      "prompt": "En una pantalla de confirmación de pedido, tienes dos botones: 'Confirmar Pedido' y 'Modificar Carrito'. Según la guía de jerarquía visual de Material 3, ¿qué tipo de botón corresponde a cada uno?",
      "hints": [
        "'Confirmar Pedido' es la acción primaria de máximo énfasis: debe ser un 'FilledButton' con fondo de color primario sólido.",
        "'Modificar Carrito' es la acción secundaria o de escape: debe ser un 'OutlinedButton' con borde fino o un 'TextButton' plano sin elevación.",
        "Colocar dos botones con el mismo peso visual genera fricción cognitiva y confunde al usuario en pantallas móviles."
      ]
    },
    {
      "id": "image-network-loading-error-builder",
      "kind": "explain",
      "prompt": "¿Por qué usar 'Image.network(url)' sin configurar los callbacks 'loadingBuilder' ni 'errorBuilder' es inaceptable en una app móvil de producción?",
      "hints": [
        "Sin loadingBuilder, la app muestra un hueco en blanco mientras la imagen se descarga de la red, dando sensación de lentitud o congelamiento.",
        "Sin errorBuilder, si el teléfono pierde cobertura o la URL de la imagen del platillo responde 404, Flutter arroja una excepción gráfica fea en pantalla.",
        "Con ambos builders se muestra un CircularProgressIndicator durante la carga y un icono amigable de respaldo si la descarga falla."
      ]
    },
    {
      "id": "richtext-mixed-styles-debug",
      "kind": "debug",
      "prompt": "Escribe un widget que renderice 'Precio total: $240.00 MXN' donde 'Precio total:' esté en color gris normal y '$240.00 MXN' esté en negritas (bold) de color verde usando RichText y TextSpan.",
      "hints": [
        "Usa: 'RichText(text: TextSpan(style: const TextStyle(color: Colors.black), children: [const TextSpan(text: 'Precio total: ', style: TextStyle(color: Colors.grey)), const TextSpan(text: '$240.00 MXN', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.green))]))'.",
        "TextSpan permite encadenar estilos tipográficos dispares dentro del mismo párrafo continuo sin crear múltiples filas o columnas rígidas.",
        "Esto garantiza que el texto respete los saltos de línea automáticos del dispositivo."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter Material 3 Components",
      "url": "https://docs.flutter.dev/ui/design/material",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter Image Widget Guide",
      "url": "https://docs.flutter.dev/ui/widgets/material",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia entre usar 'Theme.of(context).textTheme.headlineMedium' vs declarar estilos manuales con 'TextStyle(fontSize: 20)' en cuanto a consistencia de diseño?",
    "¿Cómo permite el widget 'ClipRRect' redondear las esquinas de una fotografía de comida cargada con Image.network()?",
    "¿Por qué los iconos vectoriales de la clase 'Icons' tienen un peso de descarga casi nulo frente a imágenes PNG rasterizadas?",
    "¿Cómo se desactiva visualmente un botón en Flutter asignándole 'onPressed: null' en lugar de usar condicionales imperativos?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut04-l03"
  }
}
---

## 1. Tipografía y Textos: `Text` y `RichText`

En Flutter, el widget `Text` es el elemento básico para renderizar cadenas de caracteres en pantalla:

```dart
Text(
  'Pizzeria Italiana Bella',
  maxLines: 1,
  overflow: TextOverflow.ellipsis, // Si no cabe, coloca '...'
  style: Theme.of(context).textTheme.titleLarge?.copyWith(
        fontWeight: FontWeight.bold,
        color: Colors.deepOrange,
      ),
)
```

### Textos con Estilos Mixtos (`RichText`)
Si deseas que una palabra tenga diferente color o peso dentro de la misma frase:

```dart
RichText(
  text: TextSpan(
    style: DefaultTextStyle.of(context).style,
    children: const [
      TextSpan(text: 'Tiempo estimado: ', style: TextStyle(color: Colors.grey)),
      TextSpan(text: '25-30 min', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.blue)),
    ],
  ),
)
```

---

## 2. La Familia de Botones en Material 3

Material 3 estandarizó cuatro niveles de énfasis para botones:

```dart
Column(
  spacing: 12,
  children: [
    // 1. FilledButton: Énfasis Alto (Acción primaria obligatoria)
    FilledButton.icon(
      onPressed: () => print('Pedido confirmado'),
      icon: const Icon(Icons.check),
      label: const Text('Confirmar y Pagar'),
    ),

    // 2. ElevatedButton: Énfasis Medio con sombra sutil
    ElevatedButton(
      onPressed: () => print('Ver cupón'),
      child: const Text('Aplicar Cupón de Descuento'),
    ),

    // 3. OutlinedButton: Énfasis Medio con borde delineado (Acciones secundarias)
    OutlinedButton(
      onPressed: () => print('Seguir comprando'),
      child: const Text('Agregar más platillos'),
    ),

    // 4. TextButton / IconButton: Énfasis Bajo (Acciones discretas o de navegación)
    TextButton(
      onPressed: () => print('Cancelar'),
      child: const Text('Cancelar Pedido', style: TextStyle(color: Colors.red)),
    ),
  ],
)
```

---

## 3. Imágenes e Iconos en Móvil

### Iconos Vectoriales
```dart
const Icon(
  Icons.delivery_dining,
  color: Colors.deepOrange,
  size: 32.0,
)
```

### Imágenes con Manejo de Carga y Error
En producción, una imagen de red nunca se deja sin protección contra fallos:

```dart
ClipRRect(
  borderRadius: BorderRadius.circular(12),
  child: Image.network(
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=300',
    width: 120,
    height: 120,
    fit: BoxFit.cover,
    loadingBuilder: (context, child, loadingProgress) {
      if (loadingProgress == null) return child;
      return const SizedBox(
        width: 120,
        height: 120,
        child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
      );
    },
    errorBuilder: (context, error, stackTrace) {
      return Container(
        width: 120,
        height: 120,
        color: Colors.grey.shade200,
        child: const Icon(Icons.broken_image, color: Colors.grey),
      );
    },
  ),
)
```

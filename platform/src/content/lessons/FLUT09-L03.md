---
{
  "id": "FLUT09-L03",
  "moduleId": "FLUT09",
  "order": 3,
  "method": "legacy",
  "slug": "calidad-y-rendimiento-testwidgets-flutter-devtools-eliminar-jank-a-60-120-fps-y-memory-leaks",
  "title": "Calidad y Rendimiento: testWidgets, Flutter DevTools (eliminar jank a 60/120 fps) y memory leaks",
  "summary": "Garantiza la máxima estabilidad y fluidez de tus apps: pruebas de widgets con tester.pumpAndSettle, diagnóstico de jank visual en la vista Timeline y detección de memory leaks en DevTools.",
  "estimatedMinutes": 30,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Calidad y Rendimiento: testWidgets, Flutter DevTools (eliminar jank a 60/120 fps) y memory leaks.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT09-L02"
  ],
  "activities": [
    {
      "id": "flut09-l03-act01",
      "kind": "predict",
      "prompt": "Verificar de forma automatizada que al presionar el botón de pedido aparezca el snackbar de confirmación. Usa testWidgets con WidgetTester para inflar DeliveryOrderCard, ejecutar tester.tap en el botón y validar con tester.pumpAndSettle() y expect().",
      "hints": [
        "await tester.tap(find.byType(InkWell));",
        "await tester.pumpAndSettle();",
        "expect(tapped, isTrue);"
      ]
    },
    {
      "id": "flut09-l03-act02",
      "kind": "explain",
      "prompt": "Identificar fotogramas que excedan la ventana de 16.6 ms (para 60 fps) o 8.3 ms (para 120 fps) causados por llamadas síncronas pesadas. Analiza una traza de rendimiento identificando si el cuello de botella ocurrió en el hilo UI (Dart) o en el hilo Raster (GPU).",
      "hints": [
        "UI Thread procesa código Dart y construcción del árbol de widgets.",
        "Raster Thread ejecuta instrucciones de Skia/Impeller en la GPU.",
        "Mover JSON parsing masivo a compute() libera el hilo UI devolviendo la app a 60 fps."
      ]
    },
    {
      "id": "flut09-l03-act03",
      "kind": "debug",
      "prompt": "Detectar objetos retenidos en memoria que no son recolectados tras salir de una pantalla repetidas veces. Toma dos capturas de memoria (heap snapshot) en DevTools antes y después de navegar 5 veces a una pantalla para validar que las instancias de State disminuyan a cero.",
      "hints": [
        "Si el recuento de instancias sube continuamente (+1, +2, +3...), existe un leak.",
        "Las causas más comunes son StreamSubscriptions sin cancelar o TextEditingControllers sin dispose().",
        "Presionar el botón de basura (GC) en DevTools ayuda a confirmar retenciones reales."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter testing overview",
      "url": "https://docs.flutter.dev/testing/overview",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter DevTools",
      "url": "https://docs.flutter.dev/tools/devtools",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "UI performance and rendering",
      "url": "https://docs.flutter.dev/perf/rendering/ui-performance",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia técnica entre tester.pump() y tester.pumpAndSettle() en pruebas de Flutter?",
    "¿Qué significa que un fotograma tenga color rojo en el gráfico de rendimiento de Flutter DevTools?",
    "¿Cuál es la diferencia entre problemas en el hilo UI y en el hilo Raster, y cómo se corrigen?",
    "¿Por qué es vital correr siempre los benchmarks de rendimiento en modo --profile o --release y nunca en modo --debug?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut09-l03"
  }
}
---

# Calidad y Rendimiento: testWidgets, Flutter DevTools (eliminar jank a 60/120 fps) y memory leaks

Llegar a la meta como ingeniero de software móvil exige garantizar que tu aplicación no solo se vea bien, sino que sea **inquebrantable ante fallos, consuma la batería con eficiencia y mantenga una fluidez perfecta de 60 a 120 FPS**.

En esta lección final, cerramos la escuela de Flutter con las tres disciplinas de calidad utilizadas por los equipos de ingeniería de élite:
1. **Pruebas de Widgets automatizadas (`testWidgets`)**.
2. **Eliminación de saltos de fotogramas (`Jank`)** con Flutter DevTools.
3. **Auditoría de memoria y erradicación de `Memory Leaks`**.

---

## 1. Pruebas de Widgets con `WidgetTester`

A diferencia de las pruebas de integración en emulador que tardan minutos en arrancar, las **Widget Tests** de Flutter simulan el árbol de widgets y el motor de diseño completo en la máquina de desarrollo en **milisegundos**:

```dart
// test/features/orders/presentation/delivery_order_card_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:delivery_lab/features/orders/presentation/widgets/delivery_order_card.dart';

void main() {
  testWidgets('DeliveryOrderCard renderiza datos y responde al toque', (WidgetTester tester) async {
    // 1. Preparar datos falsos (Mock)
    bool cardWasTapped = false;
    const testOrder = DeliveryOrder(
      id: '9999',
      customerName: 'Santiago Bernabéu',
      address: 'Calle Estadio 1, Madrid',
      totalAmount: 450.00,
      estimatedTime: '10 min',
      status: DeliveryStatus.inTransit,
    );

    // 2. Inflar el widget en el entorno de pruebas
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: DeliveryOrderCard(
            order: testOrder,
            onTap: () => cardWasTapped = true,
            onCallCustomer: () {},
          ),
        ),
      ),
    );

    // 3. Aserciones visuales: buscar textos en pantalla
    expect(find.text('Pedido #9999'), findsOneWidget);
    expect(find.text('Santiago Bernabéu'), findsOneWidget);
    expect(find.text('En Camino'), findsOneWidget);
    expect(find.text('\$450.00'), findsOneWidget);

    // 4. Simular interacción física de usuario
    await tester.tap(find.text('Pedido #9999'));

    // 5. Procesar animaciones y temporizadores
    await tester.pumpAndSettle();

    // 6. Validar que la lógica se ejecutó
    expect(cardWasTapped, isTrue);
  });
}
```

### `tester.pump()` vs `tester.pumpAndSettle()`
- **`pump()`**: Avanza el reloj de simulación un solo fotograma (16.6 ms).
- **`pumpAndSettle()`**: Avanza continuamente el reloj hasta que no queden animaciones, temporizadores ni transiciones activas en cola. Si tienes un `CircularProgressIndicator` infinito, `pumpAndSettle()` fallará por timeout; usa `pump()` con una duración específica en su lugar.

---

## 2. Diagnóstico de Jank a 60 y 120 FPS

Para que una pantalla se sienta completamente fluida al tacto humano:
- A **60 FPS**, cada fotograma debe renderizarse en menos de **16.6 milisegundos**.
- A **120 FPS** (pantallas ProMotion o 120Hz modernas), cada fotograma debe completarse en menos de **8.3 milisegundos**.

Si el renderizado de un fotograma tarda 30 milisegundos, el teléfono no puede actualizar la pantalla a tiempo, omitiendo un fotograma. Esto es el **Jank** (tartamudeo visual).

```
   60 FPS Presupuesto: 16.6 ms
┌──────────────────┐
│ UI Thread (Dart) │   7 ms
├──────────────────┤
│ Raster (GPU)     │   5 ms
└──────────────────┘
Total: 12 ms < 16.6 ms -> ¡Fotograma verde y fluido!

┌──────────────────────────────────────┐
│ UI Thread (Parseo JSON síncrono)     │  28 ms  <- ¡JANK! (Barra roja)
├──────────────────────────────────────┤
│ Raster (GPU)                         │   4 ms
└──────────────────────────────────────┘
Total: 32 ms > 16.6 ms -> Pérdida de 2 fotogramas
```

### ¿Cómo diagnosticar en Flutter DevTools?
1. Ejecuta siempre en modo perfil: `flutter run --profile` (**NUNCA en debug**, ya que debug contiene aserciones lentas que falsean los tiempos).
2. Abre **DevTools -> Performance**.
3. Haz scroll en la lista de pedidos.
4. Si ves barras rojas:
   - Si la barra roja es en el **UI Thread**: Estás haciendo trabajo pesado en Dart dentro de `build()` o en el hilo principal. Solución: usa `Isolate.run()` o `compute()`.
   - Si la barra roja es en el **Raster Thread**: Estás usando efectos gráficos excesivos en la GPU (como `BackdropFilter`, sombras masivas o `Opacity` sin `AnimatedOpacity`). Solución: simplifica los shaders y recorta capas con `RepaintBoundary`.

---

## 3. Prevención y cacería de Memory Leaks

Una fuga de memoria en móvil hace que el sistema operativo mate el proceso de tu aplicación silenciosamente por exceder el límite de RAM del dispositivo (**OOM - Out of Memory**).

### Lista de verificación de higiene de memoria:
- [ ] ¿Todo `TextEditingController` tiene su correspondiente `.dispose()`?
- [ ] ¿Todo `AnimationController` tiene su `.dispose()`?
- [ ] ¿Todo `StreamSubscription` tiene su `.cancel()` en el método `dispose()` o `ref.onDispose()`?
- [ ] ¿Estás usando `autoDispose` en proveedores temporales de Riverpod?
- [ ] ¿Las imágenes pesadas de red utilizan `cacheWidth` y `cacheHeight` en `ResizeImage` para no cargar bitmaps de 4000x3000 píxeles en memoria?

¡Has culminado con éxito la ruta de Flutter y Dart en Delivery Lab! Cuentas con los cimientos de lógica pura, algoritmos, interfaz declarativa, enrutamiento moderno, arquitectura de estado reactiva y control de calidad para construir cualquier producto móvil que imagines.

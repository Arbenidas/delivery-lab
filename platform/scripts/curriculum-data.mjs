const verified = '2026-08-23';

const docs = {
  git: {
    label: 'Documentación oficial de Git',
    url: 'https://git-scm.com/docs',
    version: '2.50+',
    kind: 'reference',
    lastVerified: verified,
  },
  book: {
    label: 'Pro Git',
    url: 'https://git-scm.com/book/es/v2',
    version: '2',
    kind: 'guide',
    lastVerified: verified,
  },
  yaml: {
    label: 'Especificación YAML',
    url: 'https://yaml.org/spec/1.2.2/',
    version: '1.2.2',
    kind: 'specification',
    lastVerified: verified,
  },
  github: {
    label: 'Documentación de GitHub',
    url: 'https://docs.github.com/es',
    version: 'Cloud',
    kind: 'guide',
    lastVerified: verified,
  },
  actions: {
    label: 'GitHub Actions',
    url: 'https://docs.github.com/es/actions',
    version: 'Cloud',
    kind: 'reference',
    lastVerified: verified,
  },
  java: {
    label: 'Java 21 API',
    url: 'https://docs.oracle.com/en/java/javase/21/docs/api/',
    version: '21',
    kind: 'reference',
    lastVerified: verified,
  },
  quarkus: {
    label: 'Guías de Quarkus',
    url: 'https://quarkus.io/guides/',
    version: '3.33.3.1 LTS',
    kind: 'guide',
    lastVerified: verified,
  },
  docker: {
    label: 'Docker Docs',
    url: 'https://docs.docker.com/',
    version: 'Current',
    kind: 'guide',
    lastVerified: verified,
  },
  cloud: {
    label: 'Cloud Run Docs',
    url: 'https://cloud.google.com/run/docs',
    version: 'Current',
    kind: 'guide',
    lastVerified: verified,
  },
};

const available = (
  id,
  order,
  title,
  summary,
  model,
  commands,
  incident,
  competencies,
  ref = docs.git,
  visualization,
) => ({
  id,
  prefix: id.startsWith('CAP') ? 'CAP' : id[0],
  order,
  delivery: 1,
  title,
  summary,
  model,
  commands,
  incident,
  competencies,
  ref,
  visualization,
  status: 'available',
});

const advancedDetails = {
  J00: {
    model:
      'El JDK contiene las herramientas para compilar; javac produce bytecode y la JVM lo ejecuta. JShell permite probar una idea pequeña sin crear un proyecto completo.',
    commands: ['java --version', 'javac --version', './mvnw --version'],
    incident:
      'La terminal encuentra Java 17 aunque el proyecto exige Java 21. Debes localizar qué ejecutable y qué JAVA_HOME están activos.',
    targetFile: 'pom.xml',
  },
  J01: {
    model:
      'Un tipo define valores y operaciones válidas. Los primitivos guardan valores; las variables de referencia permiten llegar a objetos y también pueden ser null.',
    commands: ['./mvnw --batch-mode -DskipTests compile', './mvnw --batch-mode test'],
    incident:
      'Una comparación compila, pero falla con un valor límite porque mezclaste conversión numérica, igualdad de referencias y control de flujo.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J02: {
    model:
      'La firma de un método establece nombre, parámetros y retorno. La sobrecarga se decide al compilar; el contrato describe algo más amplio que la sintaxis.',
    commands: [
      './mvnw --batch-mode -DskipTests compile',
      'javap -classpath target/classes -p dev.deliverylab.ReadinessResource',
    ],
    incident:
      'Una llamada deja de compilar después de añadir una sobrecarga porque null coincide con más de una firma posible.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J03: {
    model:
      'Una clase protege invariantes al controlar cómo se crea y modifica su estado. Encapsular no significa añadir getters a todos los campos.',
    commands: ['./mvnw --batch-mode test', './mvnw --batch-mode -DskipTests package'],
    incident:
      'Un objeto entra en un estado imposible porque el constructor y un setter validan reglas diferentes.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J04: {
    model:
      'Records modelan datos transparentes, enums un conjunto cerrado, interfaces capacidades y composición relaciones entre colaboradores.',
    commands: ['jshell', './mvnw --batch-mode -DskipTests compile'],
    incident:
      'Una jerarquía de herencia crece para reutilizar dos líneas y termina acoplando estados que deberían evolucionar por separado.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J05: {
    model:
      'Las colecciones modelan cardinalidad y orden; los genéricos conservan el tipo de sus elementos y permiten detectar mezclas antes de ejecutar.',
    commands: ['jshell', './mvnw --batch-mode test'],
    incident:
      'Un List sin parámetro de tipo acepta datos heterogéneos y el error aparece lejos del lugar donde se insertó el valor incorrecto.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J06: {
    model:
      'Una excepción propaga un fallo por la pila; I/O añade recursos que deben cerrarse y java.time separa instante, zona y representación local.',
    commands: ['jshell', './mvnw --batch-mode test'],
    incident:
      'Una fecha funciona en tu zona horaria y cambia de día en producción; además, el catch genérico oculta la causa original.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J07: {
    model:
      'Una lambda entrega comportamiento; un Stream describe una transformación diferida y Optional obliga a representar explícitamente la ausencia.',
    commands: ['jshell', './mvnw --batch-mode test'],
    incident:
      'Un pipeline de streams produce el resultado correcto, pero realiza trabajo duplicado y usa Optional como si fuera una colección.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J08: {
    model:
      'La concurrencia coordina tareas que se solapan. Los virtual threads abaratan tareas bloqueantes, pero no vuelven seguro el estado mutable compartido.',
    commands: ['jshell', './mvnw --batch-mode test'],
    incident:
      'Cien tareas terminan, pero el contador final pierde actualizaciones porque varias escrituras compiten sobre el mismo estado.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  J09: {
    model:
      'Maven convierte un POM y un grafo de dependencias en fases reproducibles. Las pruebas y el diagnóstico de memoria aportan evidencia distinta.',
    commands: [
      './mvnw --version',
      './mvnw --batch-mode verify',
      './mvnw --batch-mode dependency:tree',
    ],
    incident:
      'La aplicación compila en una computadora y falla en CI porque se usó Maven global, una caché antigua y una dependencia transitiva diferente.',
    targetFile: 'pom.xml',
  },
  Q00: {
    model:
      'HTTP intercambia mensajes; REST usa recursos y semántica de métodos; JSON es solo una representación, no el contrato completo de la API.',
    commands: ['./mvnw --batch-mode verify', 'curl --version'],
    incident:
      'La API responde 200 a una entrada inválida y el cliente no puede distinguir éxito, validación y fallo interno.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  Q01: {
    model:
      'Quarkus separa configuración, código de aplicación y extensiones. Dev mode recompila durante el aprendizaje; el artefacto empaquetado es el que se despliega.',
    commands: ['./mvnw quarkus:dev', 'curl http://127.0.0.1:8080/api/version'],
    incident:
      'Dev mode funciona, pero el JAR no arranca porque la fase package no produjo el formato esperado.',
    targetFile: 'pom.xml',
  },
  Q02: {
    model:
      'CDI construye y conecta objetos por alcance; la configuración externa cambia comportamiento sin recompilar ni guardar secretos en el código.',
    commands: [
      './mvnw --batch-mode test',
      'grep -n "quarkus\\|DELIVERY" src/main/resources/application.properties',
    ],
    incident:
      'Dos beans satisfacen la misma interfaz y el arranque falla; además, una variable de entorno usa un nombre que Quarkus no reconoce.',
    targetFile: 'src/main/resources/application.properties',
  },
  Q03: {
    model:
      'Un recurso HTTP traduce transporte a un DTO validado. La validación protege el borde; el modelo interno conserva las reglas del caso de uso.',
    commands: [
      './mvnw --batch-mode test',
      `curl -X POST http://127.0.0.1:8080/api/readiness -H 'Content-Type: application/json' -d '{"version":"1.0.0","sha":"abc1234","testsPassed":true,"digest":"sha256:demo"}'`,
    ],
    incident:
      'Una propiedad ausente se convierte en null y atraviesa varias capas antes de producir un error sin contexto.',
    targetFile: 'src/main/java/dev/deliverylab/ReadinessResource.java',
  },
  Q04: {
    model:
      'Los errores deben transformarse en respuestas consistentes; perfiles aíslan configuración y health expresa señales operativas comprobables.',
    commands: ['./mvnw --batch-mode verify', 'curl --fail http://127.0.0.1:8080/q/health'],
    incident:
      'El proceso está vivo, pero la ruta de health falla y el test acepta cualquier cuerpo con estado 200.',
    targetFile: 'src/test/java/dev/deliverylab/ReadinessResourceTest.java',
  },
  Q05: {
    model:
      'Una instancia stateless deriva cada respuesta de la solicitud y configuración externa. La metadata de build permite rastrear versión, SHA y ambiente.',
    commands: [
      './mvnw --batch-mode package -DskipTests',
      'java -jar target/quarkus-app/quarkus-run.jar',
      'curl http://127.0.0.1:8080/api/version',
    ],
    incident:
      'Dos revisiones responden la misma versión aunque fueron construidas desde commits distintos; falta una identidad inmutable en el artefacto.',
    targetFile: 'src/main/java/dev/deliverylab/VersionResource.java',
  },
  D00: {
    model:
      'Una imagen es contenido inmutable por capas; un contenedor es un proceso creado desde esa imagen y un registro distribuye referencias y manifests.',
    commands: [
      'docker version',
      'docker build -t readiness-api:local .',
      'docker run --rm -p 8080:8080 readiness-api:local',
    ],
    incident:
      'El contenedor funciona localmente, pero el tag fue reemplazado en el registro y ya no identifica los mismos bytes.',
    targetFile: 'Dockerfile',
    visualization: 'docker-layers',
  },
  D01: {
    model:
      'Cada instrucción del Dockerfile produce o reutiliza una capa. El contexto define qué archivos puede ver el build y el orden determina el alcance de la caché.',
    commands: [
      'docker build --progress=plain -t readiness-api:cache .',
      'docker history readiness-api:cache',
    ],
    incident:
      'Cambiar una línea Java invalida la descarga de todas las dependencias porque COPY aparece antes de la fase estable del build.',
    targetFile: 'Dockerfile',
    visualization: 'docker-layers',
  },
  D02: {
    model:
      'Un multi-stage separa herramientas de compilación del runtime. Un usuario no root reduce impacto y .dockerignore limita contexto y filtraciones.',
    commands: [
      'docker build -t readiness-api:hardened .',
      `docker inspect readiness-api:hardened --format '{{.Config.User}}'`,
      'docker run --rm -p 8080:8080 readiness-api:hardened',
    ],
    incident:
      'La imagen final contiene Maven, ejecuta como root y copia un archivo de credenciales ignorado por Git pero no por Docker.',
    targetFile: 'Dockerfile',
    visualization: 'docker-layers',
  },
  D03: {
    model:
      'PID 1 debe recibir señales; límites condicionan memoria y CPU. Un digest identifica contenido, mientras SBOM y análisis describen su cadena de suministro.',
    commands: [
      'docker build -t readiness-api:verify .',
      'docker image inspect readiness-api:verify',
      'docker scout sbom readiness-api:verify',
    ],
    incident:
      'Cloud Run intenta terminar el contenedor, pero un shell no reenvía SIGTERM y la revisión supera su periodo de apagado.',
    targetFile: 'Dockerfile',
    visualization: 'docker-layers',
  },
  A00: {
    model:
      'Un evento crea un workflow run; cada job obtiene un runner y ejecuta steps en orden. Los jobs son independientes salvo dependencias explícitas.',
    commands: ['actionlint .github/workflows/*.yml', 'gh workflow list'],
    incident:
      'El workflow existe en el repositorio, pero nunca se ejecuta porque el evento y el filtro de rama no coinciden.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A01: {
    model:
      'Cada step usa un shell y recibe contextos evaluados en momentos distintos. Una expresión de Actions no es una variable Bash.',
    commands: ['actionlint .github/workflows/*.yml', 'gh workflow view CI --yaml'],
    incident:
      'Una condición siempre resulta verdadera porque comparaste texto interpolado por el shell con una expresión evaluada por Actions.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A02: {
    model:
      'Variables describen configuración no sensible; secretos se enmascaran pero siguen entrando al proceso; outputs transportan datos explícitos entre steps y jobs.',
    commands: ['gh variable list', 'gh secret list', 'actionlint .github/workflows/*.yml'],
    incident:
      'Un secreto llega vacío a un pull request externo y un output contiene datos que deberían haber permanecido dentro de un step.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'workflow-dag',
  },
  A03: {
    model:
      'needs crea aristas en el DAG; if decide ejecución; matrix expande jobs y concurrency controla solapamiento de runs.',
    commands: ['actionlint .github/workflows/*.yml', 'gh run list --limit 10'],
    incident:
      'Dos merges despliegan en paralelo y la revisión más antigua mueve tráfico después de la nueva.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'workflow-dag',
  },
  A04: {
    model:
      'Una caché acelera trabajo reconstruible; un artefacto conserva una salida del run; un service container aporta una dependencia efímera para pruebas.',
    commands: ['gh cache list', 'gh run list --limit 10', 'gh run view --log'],
    incident:
      'El pipeline restaura una caché incompatible y confunde el ZIP que debe conservarse con dependencias que pueden regenerarse.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A05: {
    model:
      'Un reusable workflow coordina jobs completos; una composite action agrupa steps; una acción JavaScript o Docker controla su propio runtime.',
    commands: ['find .github -maxdepth 3 -type f', 'actionlint .github/workflows/*.yml'],
    incident:
      'Tres repositorios copiaron el mismo YAML y ahora aplican versiones y permisos diferentes del proceso de release.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A06: {
    model:
      'Los logs narran steps, timestamps y anotaciones. Reintentar sin formular una hipótesis borra evidencia de fallos deterministas e intermitentes.',
    commands: ['gh run list --limit 10', 'gh run watch', 'gh run view --log-failed'],
    incident:
      'El último step muestra exit 1, pero la causa útil apareció cientos de líneas antes durante la primera descarga o compilación fallida.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A07: {
    model:
      'permissions reduce el alcance de GITHUB_TOKEN; datos no confiables pueden inyectarse en shells; pinning por SHA fija la acción ejecutada y attestations enlazan procedencia.',
    commands: [
      'actionlint .github/workflows/*.yml',
      'gh api repos/OWNER/REPO/actions/permissions/workflow',
    ],
    incident:
      'Un título de pull request entra directamente en run y ejecuta caracteres interpretados por el shell con permisos de escritura.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'workflow-dag',
  },
  A08: {
    model:
      'Un runner hospedado es efímero y administrado; uno propio amplía control y superficie operativa. El gobierno define quién ejecuta, aprueba y modifica automatizaciones.',
    commands: ['gh api repos/OWNER/REPO/actions/runners', 'gh api repos/OWNER/REPO/rulesets'],
    incident:
      'Un runner persistente conserva archivos y credenciales de un job anterior que pertenecía a otra rama.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  A09: {
    model:
      'El CI de la API valida código, workflows, scripts e imagen sin publicar. Cada check debe fallar por una causa observable y reproducible.',
    commands: [
      './mvnw --batch-mode verify',
      'actionlint .github/workflows/*.yml',
      'docker build -t readiness-api:ci .',
    ],
    incident:
      'Maven pasa, pero la imagen no contiene el artefacto Quarkus porque package y el Dockerfile esperan formatos diferentes.',
    targetFile: '.github/workflows/ci.yml',
    visualization: 'workflow-dag',
  },
  C00: {
    model:
      'Proyecto y cuenta de facturación son límites distintos. Un presupuesto observa gasto y envía alertas; nunca detiene recursos por sí solo.',
    commands: [
      'gcloud version',
      'gcloud projects list',
      'gcloud billing budgets list --billing-account=BILLING_ACCOUNT_ID',
    ],
    incident:
      'La alerta del 100 % llegó y el servicio siguió generando costo porque se interpretó el presupuesto como límite duro.',
    targetFile: 'scripts/provision-cloud.sh',
    visualization: 'cloud-run-revision',
  },
  C01: {
    model:
      'gcloud conserva cuenta, proyecto, región y configuraciones nombradas. Cada comando usa ese contexto salvo que se indique un valor explícito.',
    commands: ['gcloud auth list', 'gcloud config list', 'gcloud components list'],
    incident:
      'Creaste recursos en el proyecto equivocado porque una configuración anterior seguía activa en la terminal.',
    targetFile: 'scripts/provision-cloud.sh',
    visualization: 'cloud-run-revision',
  },
  C02: {
    model:
      'Una API habilita capacidades; IAM une principal, rol y recurso; una service account representa una carga de trabajo, no una persona.',
    commands: [
      'gcloud services list --enabled',
      'gcloud iam service-accounts list',
      'gcloud projects get-iam-policy PROJECT_ID',
    ],
    incident:
      'El deploy funciona con Owner, pero nadie puede explicar qué permiso mínimo necesitaba realmente el pipeline.',
    targetFile: 'scripts/provision-cloud.sh',
    visualization: 'cloud-run-revision',
  },
  C03: {
    model:
      'Artifact Registry almacena manifests, capas, tags y digests. El tag puede moverse; el digest identifica exactamente el contenido desplegado.',
    commands: [
      'gcloud artifacts repositories list --location=us-central1',
      'gcloud artifacts docker images list us-central1-docker.pkg.dev/PROJECT_ID/delivery',
    ],
    incident:
      'Producción usa latest y una nueva publicación cambia el contenido sin cambiar la configuración declarada del servicio.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'release-flow',
  },
  C04: {
    model:
      'Cloud Run ejecuta un contenedor Linux amd64 que escucha en 0.0.0.0:$PORT y responde a señales. La imagen no puede asumir disco persistente.',
    commands: [
      'docker image inspect readiness-api:ci',
      'docker run --rm -e PORT=8080 -p 8080:8080 readiness-api:ci',
    ],
    incident:
      'La imagen inicia localmente en localhost:8080, pero Cloud Run no puede enrutar tráfico porque el proceso no escucha en 0.0.0.0:$PORT.',
    targetFile: 'Dockerfile',
    visualization: 'cloud-run-revision',
  },
  C05: {
    model:
      'Cada despliegue crea una revisión inmutable. Escalado y concurrencia deciden cuántas solicitudes comparten instancia y cuándo aparecen nuevas instancias.',
    commands: [
      'gcloud run services describe delivery-readiness-api --region us-central1',
      'gcloud run revisions list --service delivery-readiness-api --region us-central1',
    ],
    incident:
      'Una revisión soporta carga ligera, pero agota memoria cuando ochenta solicitudes concurrentes comparten la misma instancia.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'cloud-run-revision',
  },
  C06: {
    model:
      'Una startup probe decide cuándo comenzar a servir; health aporta observación de aplicación y Secret Manager entrega valores sin hornearlos en la imagen.',
    commands: [
      'gcloud secrets list',
      'gcloud run services describe delivery-readiness-api --region us-central1',
    ],
    incident:
      'La nueva revisión nunca queda lista porque la probe consulta una ruta protegida y el runtime no tiene permiso para leer un secreto.',
    targetFile: 'src/main/resources/application.properties',
    visualization: 'cloud-run-revision',
  },
  C07: {
    model:
      'Workload Identity Federation intercambia la identidad OIDC de un workflow por credenciales temporales, restringidas por repositorio y rama.',
    commands: [
      'gcloud iam workload-identity-pools list --location=global',
      'gcloud iam service-accounts get-iam-policy DEPLOY_SERVICE_ACCOUNT',
    ],
    incident:
      'La autenticación funciona desde cualquier rama porque la condición del proveedor no valida repository ni ref.',
    targetFile: 'scripts/provision-cloud.sh',
    visualization: 'workflow-dag',
  },
  C08: {
    model:
      'El CD construye una vez, publica por SHA, resuelve el digest y despliega ese digest. La evidencia conecta commit, run, imagen y revisión.',
    commands: [
      'gh run list --workflow deploy.yml --limit 10',
      'gcloud run services describe delivery-readiness-api --region us-central1',
    ],
    incident:
      'El pipeline prueba una imagen y despliega otra porque reconstruye después del check o usa un tag mutable.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'release-flow',
  },
  C09: {
    model:
      'Logs, métricas y trazas responden preguntas diferentes. La metadata de versión permite segmentar señales por SHA y revisión.',
    commands: [
      `gcloud logging read 'resource.type="cloud_run_revision"' --limit 20`,
      'gcloud run services describe delivery-readiness-api --region us-central1',
    ],
    incident:
      'La latencia aumenta, pero el promedio global oculta que solo una revisión nueva concentra los errores.',
    targetFile: 'src/main/java/dev/deliverylab/VersionResource.java',
    visualization: 'cloud-run-revision',
  },
  C10: {
    model:
      'El tráfico puede repartirse entre revisiones. Un rollback mueve tráfico a bytes ya conocidos; no reconstruye ni borra la revisión defectuosa.',
    commands: [
      'gcloud run revisions list --service delivery-readiness-api --region us-central1',
      'gcloud run services update-traffic delivery-readiness-api --region us-central1 --to-revisions REVISION=100',
    ],
    incident:
      'Una entrega eleva errores. Debes detener el avance, conservar evidencia, mover tráfico y explicar cuándo corregir hacia adelante.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'cloud-run-revision',
  },
  CAP00: {
    model:
      'El capstone une PR, checks, merge, SHA, digest, revisión, tráfico, tag y limpieza en una cadena de evidencia reproducible.',
    commands: [
      'gh pr checks --watch',
      'gh run watch',
      'gcloud run services describe delivery-readiness-api --region us-central1',
      './scripts/cleanup-cloud.sh',
    ],
    incident:
      'El despliegue terminó verde, pero no puedes demostrar qué digest recibió tráfico ni recuperar la revisión anterior sin improvisar.',
    targetFile: '.github/workflows/deploy.yml',
    visualization: 'release-flow',
  },
};

const roadmap = (id, order, delivery, title, summary, competencies, ref) => ({
  ...advancedDetails[id],
  id,
  prefix: id.startsWith('CAP') ? 'CAP' : id[0],
  order,
  delivery,
  title,
  summary,
  competencies,
  ref,
  status: 'available',
});

export const modules = [
  available(
    'O00',
    0,
    'Operar con seguridad',
    'Terminal, archivos, ayuda y evidencia antes de modificar un repositorio.',
    'La terminal ejecuta programas dentro de una carpeta actual. Un comando tiene nombre, argumentos, salida y código de estado.',
    ['pwd', 'ls -la', 'git --version', 'git help status'],
    'Ejecutaste un comando desde la carpeta equivocada. Debes probar dónde estás antes de corregir.',
    ['terminal segura', 'lectura de documentación'],
    docs.git,
  ),
  available(
    'G00',
    1,
    'Configurar Git y pedir ayuda',
    'Identidad, configuración por alcance y documentación integrada.',
    'Git combina configuración de sistema, usuario y repositorio. La fuente más específica gana; no existe una única “configuración de Git”.',
    [
      'git config --list --show-origin',
      'git config --local user.name "Tu Nombre del Lab"',
      'git help config',
    ],
    'Un commit usa un correo inesperado porque el repositorio tiene una configuración local que reemplaza la global.',
    ['git config', 'git help'],
    docs.git,
  ),
  available(
    'G01',
    2,
    'Snapshots y objetos',
    'Commits como instantáneas conectadas, no como una lista de cambios.',
    'Un commit apunta a un árbol, a uno o más padres y a metadatos. Su SHA identifica contenido; cambiar el contenido cambia el identificador.',
    ['git init', 'git add .', 'git commit -m "docs: primer snapshot"', 'git cat-file -p HEAD'],
    'Dos commits tienen mensajes iguales pero SHA distintos. Debes explicar qué objeto o metadato cambió.',
    ['objetos Git', 'snapshots'],
    docs.book,
    'git-graph',
  ),
  available(
    'G02',
    3,
    'Working tree, index y commit',
    'Dominar las tres zonas que explican add, restore y commit.',
    'El working tree es lo que editas; el index es la propuesta exacta del siguiente commit; HEAD es el commit actual.',
    ['git status --short', 'git diff', 'git diff --staged', 'git add -p'],
    'Creías haber incluido dos cambios, pero el commit solo contiene uno. El diagnóstico empieza comparando ambos diffs.',
    ['index', 'staging selectivo'],
    docs.book,
    'git-graph',
  ),
  available(
    'G03',
    4,
    'Leer cambios e historia',
    'Diff, log y blame como herramientas de investigación.',
    'Un diff compara dos estados. log selecciona y presenta commits. blame aporta contexto, no culpables.',
    [
      'git diff --word-diff',
      'git log --graph --oneline --decorate --all',
      'git show HEAD',
      'git blame -L 1,20 README.md',
    ],
    'Una regresión apareció “ayer”. Debes convertir esa frase en un rango de commits verificable.',
    ['historia', 'investigación'],
    docs.git,
    'git-graph',
  ),
  available(
    'G04',
    5,
    'Refs, HEAD y ramas',
    'Entender que una rama es un nombre móvil y HEAD indica qué actualizas.',
    'Una rama es una referencia a un commit. HEAD suele apuntar a una rama; en detached HEAD apunta directamente a un commit.',
    [
      'git branch --show-current',
      'git switch -c feat/evidencia',
      'git rev-parse HEAD',
      'git show-ref --heads',
    ],
    'Creaste commits en detached HEAD. Debes conservarlos antes de cambiar de rama.',
    ['ramas', 'HEAD'],
    docs.book,
    'git-graph',
  ),
  available(
    'G05',
    6,
    'Merge y conflictos',
    'Integrar historias y resolver contenido con intención.',
    'Merge encuentra una base común y combina dos líneas. Un conflicto no es un error de Git: es una decisión que Git no puede tomar por ti.',
    ['git merge --no-ff feat/evidencia', 'git status', 'git diff --cc', 'git merge --abort'],
    'Ambas ramas editaron la misma línea. Debes reconstruir la intención, probar y registrar la resolución.',
    ['merge', 'conflictos'],
    docs.book,
    'git-graph',
  ),
  available(
    'G06',
    7,
    'Rebase, cherry-pick y stash',
    'Mover o seleccionar trabajo sin confundir historia con archivos.',
    'Rebase copia commits sobre una base nueva; cherry-pick copia commits elegidos; stash guarda estados de trabajo temporalmente.',
    [
      'git rebase main',
      'git cherry-pick <sha>',
      'git stash push -u -m "pausa"',
      'git range-diff main...HEAD',
    ],
    'Rebasaste una rama compartida y el push fue rechazado. Debes explicar por qué cambiaron los SHA.',
    ['rebase', 'cherry-pick', 'stash'],
    docs.book,
    'git-graph',
  ),
  available(
    'G07',
    8,
    'Remotos y sincronización',
    'Separar fetch, pull, push y ramas de seguimiento.',
    'origin/main es una referencia local que recuerda el último estado descargado. fetch actualiza información; merge o rebase integra.',
    ['git remote -v', 'git fetch --prune', 'git branch -vv', 'git push -u origin feature/timeout'],
    'Tu rama dice estar al día, pero GitHub muestra commits nuevos. Debes identificar qué referencia está desactualizada.',
    ['remotos', 'fetch y push'],
    docs.book,
    'git-graph',
  ),
  available(
    'G08',
    9,
    'Pull requests y checks',
    'Usar una PR personal para revisar el cambio, no solo para pedir permiso.',
    'Una PR representa una comparación entre ramas y una conversación auditable. Los checks aportan evidencia automatizada, no certeza absoluta.',
    [
      'git init -b main',
      'git add .',
      'git commit -m "chore: initialize capstone"',
      'gh repo create DELIVERY_REPO --public --source=. --remote=origin --push',
      'git switch -c test/first-pr',
      'git commit --allow-empty -m "test: verify pull request checks"',
      'git push -u origin test/first-pr',
      'gh pr create --fill',
      'gh pr checks --watch',
    ],
    'El diff local está limpio pero un check remoto falla. Debes abrir el log y encontrar el primer error útil.',
    ['pull requests', 'checks'],
    docs.github,
    'workflow-dag',
  ),
  available(
    'G09',
    10,
    'Recuperar, diagnosticar y versionar',
    'Reflog, revert, reset, bisect, worktrees, hooks, firma, SemVer y releases.',
    'Recuperar trabajo y publicar versiones son problemas distintos: reflog rastrea movimientos locales; SemVer comunica compatibilidad pública.',
    [
      'git reflog',
      'git revert <sha>',
      'git bisect start',
      'git worktree add ../hotfix -b hotfix',
      'git tag -a v1.0.0 -m "v1.0.0"',
    ],
    'Un commit defectuoso llegó a main y además existe una versión publicada. Debes elegir entre revertir, mover una referencia o publicar un parche.',
    ['recuperación', 'SemVer', 'tags'],
    docs.git,
    'release-flow',
  ),
  available(
    'Y00',
    11,
    'YAML sin magia',
    'Escalares, listas, mapas, indentación y strings multilínea.',
    'YAML serializa un árbol de nodos. La indentación expresa parentesco; no existe una instrucción “mágica” escondida en el archivo.',
    ['node scripts/inspect-yaml.mjs fixtures/workflow-basic.yml'],
    'Un paso quedó fuera de steps por dos espacios. El archivo puede ser YAML válido y aun tener una estructura inútil para GitHub.',
    ['árbol YAML', 'indentación'],
    docs.yaml,
    'yaml-tree',
  ),
  available(
    'Y01',
    12,
    'Reutilización y validación YAML',
    'Anchors, aliases, merge keys, schemas y errores de interpretación.',
    'Un parser YAML produce datos; cada consumidor impone su propio esquema. Que YAML acepte una clave no significa que GitHub Actions la entienda.',
    [
      'node scripts/inspect-yaml.mjs fixtures/workflow-anchors.yml',
      'node scripts/inspect-yaml.mjs fixtures/workflow-basic.yml',
    ],
    'El parser acepta el workflow pero GitHub rechaza una expresión. Debes separar error YAML, error de esquema y error de ejecución.',
    ['anchors', 'schemas', 'diagnóstico YAML'],
    docs.yaml,
    'yaml-tree',
  ),

  roadmap(
    'J00',
    13,
    2,
    'JDK, JVM y JShell',
    'Instalar Java 21, compilar y observar bytecode.',
    ['JDK 21', 'JVM'],
    docs.java,
  ),
  roadmap(
    'J01',
    14,
    2,
    'Tipos y control',
    'Tipos primitivos, referencias y flujo de control.',
    ['tipos Java', 'control'],
    docs.java,
  ),
  roadmap(
    'J02',
    15,
    2,
    'Métodos',
    'Firmas, parámetros, retorno y sobrecarga.',
    ['métodos', 'contratos'],
    docs.java,
  ),
  roadmap(
    'J03',
    16,
    2,
    'Clases y encapsulación',
    'Estado, constructores y límites de una clase.',
    ['clases', 'encapsulación'],
    docs.java,
  ),
  roadmap(
    'J04',
    17,
    2,
    'Modelado moderno',
    'Records, enums, interfaces y composición.',
    ['records', 'composición'],
    docs.java,
  ),
  roadmap(
    'J05',
    18,
    2,
    'Colecciones y genéricos',
    'Modelar grupos sin perder seguridad de tipos.',
    ['colecciones', 'genéricos'],
    docs.java,
  ),
  roadmap(
    'J06',
    19,
    2,
    'Errores, archivos y tiempo',
    'Excepciones, I/O y fechas con zonas.',
    ['excepciones', 'I/O'],
    docs.java,
  ),
  roadmap(
    'J07',
    20,
    2,
    'Lambdas, streams y Optional',
    'Transformar datos y expresar ausencia.',
    ['streams', 'Optional'],
    docs.java,
  ),
  roadmap(
    'J08',
    21,
    2,
    'Concurrencia',
    'Tareas, virtual threads y límites compartidos.',
    ['concurrencia', 'virtual threads'],
    docs.java,
  ),
  roadmap(
    'J09',
    22,
    2,
    'Maven, pruebas y diagnóstico',
    'Wrapper, dependencias, JUnit, memoria y GC.',
    ['Maven', 'JUnit'],
    docs.java,
  ),
  ...[
    'HTTP, REST y JSON',
    'Proyecto Quarkus y dev mode',
    'CDI y configuración',
    'Recursos, DTO y validación',
    'Errores, perfiles, health y pruebas',
    'Stateless y metadata de build',
  ].map((title, i) =>
    roadmap(
      `Q0${i}`,
      23 + i,
      2,
      title,
      `Quarkus 3.33.3.1 LTS: ${title.toLowerCase()}.`,
      ['Quarkus', 'API REST'],
      docs.quarkus,
    ),
  ),
  ...[
    'Imágenes, contenedores y registros',
    'Dockerfile, contexto, capas y caché',
    'Multi-stage y usuario no root',
    'Señales, límites, SBOM y digests',
  ].map((title, i) =>
    roadmap(
      `D0${i}`,
      29 + i,
      3,
      title,
      `Construcción reproducible: ${title.toLowerCase()}.`,
      ['Docker', 'supply chain'],
      docs.docker,
    ),
  ),
  ...[
    'Eventos, workflows, runners y steps',
    'Shells, contextos y expresiones',
    'Variables, secretos y outputs',
    'DAG, matrices y concurrencia',
    'Caché, artefactos y servicios',
    'Reutilización y acciones',
    'Logs, reintentos y gh',
    'Permisos, pinning y attestations',
    'Runners y gobierno',
    'CI de Quarkus',
  ].map((title, i) =>
    roadmap(
      `A0${i}`,
      33 + i,
      3,
      title,
      `GitHub Actions: ${title.toLowerCase()}.`,
      ['GitHub Actions', 'CI'],
      docs.actions,
    ),
  ),
  ...[
    'Cuenta, proyecto y presupuesto',
    'gcloud y configuración',
    'APIs, IAM y service accounts',
    'Artifact Registry',
    'Contrato de contenedores',
    'Revisiones, escalado y concurrencia',
    'Probes y secretos',
    'Workload Identity Federation',
    'Despliegue continuo',
    'Observabilidad',
    'Tráfico, rollback e incidentes',
  ].map((title, i) =>
    roadmap(
      `C${String(i).padStart(2, '0')}`,
      43 + i,
      4,
      title,
      `Cloud Run: ${title.toLowerCase()}.`,
      ['Cloud Run', 'operación'],
      docs.cloud,
    ),
  ),
  roadmap(
    'CAP00',
    54,
    4,
    'Capstone: entrega completa',
    'PR fallida y corregida, merge verde, digest, revisión, release, rollback y limpieza.',
    ['capstone', 'evidencia de producción'],
    docs.cloud,
  ),
];

export const deliveryNames = {
  1: 'Git y YAML',
  2: 'Java y Quarkus',
  3: 'Docker y GitHub Actions',
  4: 'Cloud Run y capstone',
};

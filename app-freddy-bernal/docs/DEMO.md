# Recorrido de demostración (seis roles desde el 27/10; guías y tutoriales desde el 28/10; Redes por formato y Mensajes por canales desde el 29/10; la web pública y la atención ciudadana desde el 06/11)

**Link:** el de la versión de prueba de Vercel (`README.md`). En local: `npm run build && npm start` (o `npm run dev`)
→ http://localhost:3000 es la web pública y http://localhost:3000/panel el panel del equipo.

Todo es **inventado**. Para entrar, **toca el rol** en la lista «Versión de demostración»: entras directo, sin código
ni doble factor (atajo solo para probar, `DEMO_SHORTCUTS`). Para ver el flujo real (código por correo + doble factor
con Google Authenticator), pon `DEMO_SHORTCUTS=false` en Vercel. Con datos reales el atajo no existe.

| Rol | Correo | Qué tocar |
|---|---|---|
| Redes | `redes@demo.test` | **Agenda**: los eventos salen en lista, sin fecha ni hora (los realizados no están ahí: van a la Biblioteca). Abre «Entrega de viviendas…» → **Storyboard** → «Agregar bloque» → «Guardar storyboard». En **Hoy**, «Notas de Grabación nuevas» (o en **Biblioteca**) abre «Entrega de la cancha techada de El Mirador» → **Material**: la nota para el editor y el storyboard con el que grabó Grabación, y «Descargar todo el material» (todo el material de la pauta en una carpeta, o uno por uno en el teléfono). **Redes** (menú) → el **tablero**: toca un número de la tabla (por ejemplo Reels × Imagen faltante) y te lleva a esa tarjeta, abierta; tócalo otra vez y va a la siguiente. En la barra de secciones → **Reels** → «Jornada de salud escolar» (borrador sin archivo): escribe una toma, sube un video, «Generar copies» abre la pieza en grande con **fórmula, voz y cierre** → «Escribir desde la ficha» → los tres largos con su contador; de vuelta en la tarjeta, el **nivel** (verde, amarillo o rojo) y «Enviar a aprobación» (dice qué falta). **Posts** → pestaña «Mes 2» → toca **Reels** en la barra: sigue en Mes 2 (una sola lista de meses); «+ Nuevo mes» crea otro. **Feed** → toca un espacio vacío → Posts → «Rutas para conocer el estado» («Sin archivo») → queda en la celda con su número (el #1 es el de abajo a la derecha); en el teléfono, toca una celda llena → «Publicar antes». En Posts, «Tips para ahorrar agua» (aprobada: «En revisión · ✓ Lista») → «Ya lo publiqué» con un link → la tarjeta se pone verde, y su celda del feed dice «✓ Publicado». En cualquier tarjeta: «Diseño aprobado» o «Diseño desaprobado» con la nota, las estrellas de receptividad y «Agregar aviso» («Antes de publicar»). **Tweets** → «Tweets de la semana» → pega o sube un .docx → «Separar tweets» → mira repetidos y largos → «Repartir en la semana y enviar a aprobación»; ya aprobada, la tanda → «Programar» |
| Redes (otra vez) | `redes@demo.test` | **Publicar** → la pieza aprobada → elige redes (cada una dice si el video sirve y qué arreglar) → paquete → pon una hora: avisa si es mala para esa red → paquete → pega un link → «Ya lo publiqué» → carga vistas y me gusta. «Registrar lo que publicó el jefe» para un video que subió él. **Resultados** → «¿A qué hora nos va mejor?» |
| Jefe | `jefe@demo.test` | **Todo lo aprueba él.** **Por aprobar**: «Aprobar todas las verdes (2)» de un toque; abre «Avance del puente La Quebrada» (amarilla) → pausa el video y comenta si quiere → marca la lista «Antes de aprobar» → «Aprobar» o «Pedir cambios»; la roja («Aclaratoria sobre el servicio de agua») igual. Pestaña **Tweets** → «Aprobar marcados». En **Inicio** (también «Aprobar todas las verdes» de un toque), cuatro botones grandes con sus números en vivo: **Política** (eventos de hoy, «Esperan tu decisión», por ponerle fecha, y «Lo que voy a decir» en letra grande; la nota de 1 a 10 y aceptar o rechazar van en el evento, en la tarjeta «Tu decisión»), **Obras** (las fichas del IVT por estado y por municipio), **Redes** (debajo, «Notas de Grabación nuevas»: el título de «Entrega de la cancha techada de El Mirador», que abre su pestaña Material con la nota para el editor) y **Digital**. Menú: Inicio, Agenda, Por aprobar, **Redes** (el tablero de Redes, con «Lo demás de Redes»: Tweets, Publicar, Resultados y Biblioteca, con lo que espera en cada una) y «Más» (Obras, Municipios, Digital) |
| Jefe (Redes) | `jefe@demo.test` | **Redes** → **Posts** → «La vecina que volvió a tener agua» (en revisión, con el aviso «Antes de publicar») → «Revisar» abre su sala: marca la lista y «Leí los avisos de cumplimiento» → «Aprobar» → vuelve solo a la tarjeta, abierta, con «En revisión · ✓ Lista». Lo mismo con el carrusel «Cómo pedir un operativo» en **Carruseles**. En una aprobada, «Diseño desaprobado» pregunta «¿Pedir cambios también?». Los tres puntos de una tarjeta → «Eliminar» (solo él; no se borra de verdad: Administración la recupera). **Fin de mes** (o su Inicio → Redes → «Resumen del mes»): el resumen del mes, la rendición de cuentas |
| Despacho | `despacho@demo.test` | **Hoy** empieza con «Por ponerle fecha» (la obra del IVT y el reporte de política que esperan fecha) → «Ponerle fecha» la convierte en evento. **Agenda** en calendario (día, semana, mes) → «Nuevo evento» o «Visita de obra» con la ficha técnica (avisa si choca con otro). En un evento: «Mover», «Cambiar fecha o lugar» y «Cancelar» con su motivo («Volver a la agenda» lo trae). Menú: Hoy, Agenda, Obras, Municipios y Biblioteca |
| Grabación | `grabacion@demo.test` | **Agenda** (con fecha y lugar: solo los suyos) → «Jornada de salud…» → **Material** → sube «Jefe hablando» (corta el wifi a la mitad: sigue sola al volver); en «Entrega de Grabación», sube el storyboard con el que grabó (foto, PDF o escrito) y deja la nota para el editor (sin hora, fecha, dirección ni teléfonos: Redes la lee) |
| Director de política | `politica@demo.test` | Entra a **Municipios**: lo vencido arriba («Bote de aguas negras…»), los 29 municipios con sus contadores y filtros. «Nueva ficha comunitaria» → «¿Va a la agenda del jefe?» → «Guardar y avisar al jefe»: le llega «Por ponerle fecha» al jefe y al despacho. Cuando le ponen fecha, ve «Ya tiene fecha», nunca la fecha. No ve agenda, piezas ni tweets |
| Director del IVT | `ivt@demo.test` | Entra a **Obras**: sus fichas por estado (borrador, por ponerle fecha, con fecha). «Nueva ficha de obra» y, ya guardada, sus fotos del antes y del avance (la subida aguanta mala señal) y «Generar diálogo FAB» (lo que Hillary pidió como «Generame un diálogo FAB con esto»: solo con las cifras de la ficha). No pone fecha ni hora; cuando el jefe o el despacho se la ponen, la ve en **Agenda** («Mis visitas de obra»), solo de sus obras |
| Administración | `admin@demo.test` | **Ajustes** → Equipo (invitar, roles, cerrar sesiones), categorías, fórmulas, horarios de tweets, reglas de video por red, **Cupo y pilares** (el cupo de cada formato, los pilares y «Piezas eliminadas» → «Recuperar»), buzón de correos y registro de cambios. «Ver como…» arriba cambia los menús (no los permisos). Lee la agenda, pero no crea eventos ni pone fecha; no ve los contactos de las fichas comunitarias, y en Equipo no puede darse roles ni ser también el jefe o el despacho (D-41) |

Paso a paso por rol: `GUIA-POR-ROL.md` (no se manda todavía: Hillary pidió probar cada rol antes, 25/10). La misma
guía está en la app: «Mi cuenta» → «Ayuda y guías».

## Redes por formato (29/10): qué probar primero
Todo lo de Redes viene sembrado en **Mes 1** (piezas inventadas para FB: 8 posts, 12 reels, 4 carruseles, 12 historias,
2 de YouTube y 1 de fin de mes; 21 de los 24 espacios del feed ocupados), igual en todos los servidores. Lo más seguro es
probar **sobre lo sembrado**:
1. **Abrir:** el tablero, cada sección, una tarjeta (los tres puntos → «Abrir la pieza» la muestra en grande), el feed y
   «Buscar en Redes» («agua» trae piezas de varios formatos y un tweet).
2. **Mover en el feed:** tocar una celda llena → «Publicar antes», «Publicar después», «Cambiar de espacio», «Mover a otro
   mes» o «Quitar del feed»; ninguna borra la pieza, y una pieza nunca queda en dos espacios.
3. **Aprobar lo que ya está en revisión** (con `jefe@demo.test`): el post «La vecina que volvió a tener agua» y el
   carrusel «Cómo pedir un operativo» con «Revisar»; las dos verdes, de un toque, con «Aprobar todas las verdes (2)».
4. **Lo que nunca aparece:** con Redes, ninguna fecha ni hora de un evento en el tablero, las secciones, el feed ni la
   búsqueda; una pieza que nace de un evento dice solo «Ver evento».

**Lo que puede perderse al recargar** (cada servidor de Vercel tiene su base, D-39): lo que se crea o se sube (un reel
nuevo, una imagen, un mes nuevo, un cambio en el feed) vive solo en el servidor donde se hizo. Lo recién creado se abre
en la misma pantalla y la miniatura recién subida se ve desde el teléfono; si después otro servidor contesta, la tarjeta
dice «Esta pieza no está en esta copia de la demostración» («Se creó en otra copia de la demostración…») o «La
miniatura está en otra copia de la demostración.». Un aviso lo explica una vez por persona en Redes, con «Entendido»
(«La demostración corre en varias copias a la vez y cada una guarda lo suyo…»). La comparación con la referencia,
pantalla por pantalla, está en `docs/capturas/mila-vs-fb/README.md`.

## Mensajes, guías y tutoriales (28/10): qué probar primero
Con cualquier rol del equipo, en este orden:
1. **El tutorial de tu pantalla.** «Mi cuenta» (arriba a la derecha) → «Ver el tutorial de esta pantalla» (en el
   inicio, «Bienvenida», que termina con «Seguir» al tutorial de tu inicio). También lo ofrece 360 con una franja
   junto a su botón, «¿Te muestro esta pantalla?», a los 4 segundos: una vez por tutorial y como mucho una por día. Si
   tocas la X dos veces, deja de ofrecer y lo dice; se vuelve a prender en «Ayuda y guías» → «Volver a ofrecerme
   ayuda». Escape sale del tutorial.
2. **La guía de tu trabajo.** «Mi cuenta» → «Ayuda y guías»: «Mi trabajo, paso a paso» (tres pestañas: «Tu trabajo»,
   «Paso a paso», «Cada pantalla»), «Qué se hace en cada pantalla», «Cómo va el trabajo entre todos» (los 8 flujos, con
   «tú» en tus pasos) y «Tutoriales de mis pantallas». El jefe ve además «La guía de cada persona» (las seis);
   Administración tiene la suya aparte («Guía de administración»).
3. **Mensajes.** Los globitos arriba, junto a la campana, con «1 sin leer» (cada persona del equipo tiene un canal sin
   leer). Son canales: «Todo el equipo» y los que armó el jefe; cada quien ve solo los suyos (Daniela, de Redes, ve
   «Grabación y Redes» y el archivado «Jornada de salud», nunca «Jefe y despacho»). Abre un canal: arriba dice «N
   personas»; tócalo y sale la lista «Miembros», con el jefe primero. Escribe. El ⋯ del canal silencia el teléfono.
4. **La regla de la agenda en Mensajes** (entra como `jefe@demo.test` y abre «Grabación y Redes», donde está Redes):
   escribe «mañana sale la pieza» → la app pregunta «“mañana”: ¿dice cuándo va el jefe? Si es de la agenda, no va
   aquí.» con «Enviar igual» y «Corregir» (E1, D-52); escribe «a las 10:30» → lo avisa mientras escribes y la base no
   lo deja enviar (el texto se queda en la caja). Un teléfono no se manda con nadie. Con `grabacion@demo.test`, un
   «2:15» suelto pregunta si es un tiempo del video («Sí, es del video»).
5. **Lo del jefe:** «Mensajes» → «Nuevo canal»: nombre, para qué es y quiénes van (él está en todos, ya marcado).
   En el canal, ⋯ → «Editar canal»: agrega o quita gente (si quita a alguien, pregunta antes) y «Guardar»; ⋯ →
   «Archivar» (pregunta antes) lo manda a «Archivados»; «Solo el jefe escribe» en un canal o en «Todo el equipo». En la
   campana le llega un aviso cuando Administración da un rol del equipo («Un rol
   nuevo en el equipo») o invita a alguien («Alguien nuevo en el equipo»).
6. **Administración** (`admin@demo.test`): no tiene los globitos, y `/mensajes` la devuelve a su inicio con «Esa pantalla
   no es de tu rol». En Equipo, la opción «Jefe (lo da quien instala la app)» está apagada (D-58).
7. **360 y Mensajes:** pregúntale «¿qué me escribió Daniela?» o «dile a Kevin que ya subí la pieza»: contesta que no
   lee ni manda mensajes, con el botón a Mensajes. «Muéstrame cómo se usa esta pantalla» trae «Ver el tutorial de…».

**Lo que la demo no puede mostrar de Mensajes (para Hillary; la pantalla no lo dice):** cada servidor de Vercel tiene
su base en memoria. Lo sembrado es igual en todos (mismos ids), pero un mensaje, un canal nuevo o un cambio de miembros
vive solo en el servidor donde se hizo: con otra cuenta o en otro teléfono puede no verse, y un canal creado en otro
servidor dice «Este canal no está en tu lista: o no estás en él, o se creó en otra copia de la demostración.»
(D-88). Con el canal abierto, si la revisión de cada 5 s o un envío llega a otro servidor, la pantalla sigue como
estaba (un envío devuelve el texto a la caja con esa misma frase): «Ya no estás en este canal.» sale solo cuando la
base de ese servidor dice que el jefe te sacó. Dos personas en un canal desde dos teléfonos se prueba en `fb-dev`. La demo es una base de prueba con datos
inventados: lo que se escribe ahí se pierde cuando el servidor se reinicia.

**A mano, en un Android de verdad** (no se automatiza): el teclado no tapa la caja de escribir; Enter hace salto de
línea y solo el botón «Enviar» manda; el aviso de un mensaje en la pantalla de bloqueo dice «Mensaje nuevo · De …» sin
el texto; un tutorial con el teclado cerrado (el anillo cae sobre lo que señala).

## Lo nuevo para probar
- **360, el asistente:** el botón redondo abajo a la derecha, en cualquier pantalla y con cualquier rol. Prueba «¿cómo te
  llamas?», «¿qué tengo pendiente?», «¿cuándo es mejor publicar en TikTok?» y «quiero hablar con alguien» (a
  Administración le llega el aviso). Sin IA: contesta en modo demostración. Administración lo enseña en Ajustes → Asistente.
- **Avisos al teléfono:** Mi perfil → «Activar avisos» → «Probar aviso». En iPhone, primero agrega la app a la pantalla
  de inicio. También ahí: horas de silencio y resumen diario por correo (queda en el buzón).
- **Modo sol:** menú de la cuenta (arriba a la derecha) → «Modo sol».
- **Seis roles:** jefe, director de despacho, director de política, director del IVT, grabación y redes. Secretaría y
  Supervisión ya no están (lo que aprobó Supervisión sigue en el registro con su autor). Administración es el rol técnico.
- **Administración:** en Equipo ve quién tiene doble factor y lo puede reiniciar; en el material, «Quitar» lo subido por error.

## Para mostrar la seguridad
- Con redes abierto en un teléfono y el jefe en otro: redes nunca ve la hora; el jefe sí.
- Redes no puede aprobar: el botón no está, y aunque lo intente por la API, la base lo rechaza. Tampoco elimina piezas,
  ni Administración (solo las recupera); un diseño que el jefe desaprueba después de aprobar no se puede publicar.
- El IVT y política no tienen «Ponerle fecha»; solo el jefe y el despacho la ponen (también en la base).
- Ajustes → Registro de cambios: quién hizo qué (de Mensajes, solo que hubo un mensaje, un canal o un cambio de
  miembros, quién y cuándo: nunca el texto, el nombre del canal ni los miembros).
- Mensajes: cada quien lee solo sus canales; el jefe está en todos; administración y 360 no entran.

## La web pública y la atención ciudadana (06/11)
`/` es la **web pública** (con la franja «Versión de prueba. El contenido es de ejemplo.» y sin buscadores) y `/panel`
la entrada del equipo (la app instalada abre ahí). En «Entrar como…» (`/entrar`, tarjeta «Versión de demostración»),
bajo **«La web y la atención ciudadana»**, hay una persona inventada por cada rol nuevo; fuera de los atajos, todas
entran con doble factor. Cómo se usa cada pantalla: `docs/MANUAL-ADMIN-WEB.md` y `docs/MANUAL-ATENCION.md`.

| Rol | Correo | Qué tocar |
|---|---|---|
| Editor de la web | `web.editora@demo.test` | **Web** → «Noticias y comunicados» → «Nueva noticia» → título → «Crear borrador»; escribe, «Guardar borrador», «Vista previa» y «Enviar a aprobación» (la lista «falta esto» dice qué falta). «Páginas» → «Inicio»: «Agregar un bloque», «Subir», «Bajar», «Ocultar». «Biblioteca» → «Subir una foto» (pide el texto alternativo). No tiene «Publicar», ni «Ajustes del sitio», ni ve solicitudes |
| Aprobador de la web | `web.aprobador@demo.test` | **Web** → «Por aprobar»: «Ferias de alimentos del fin de semana (demo)» (primera publicación) y «Limpieza y canalización de quebradas (demo)» (un cambio a algo ya publicado: el público sigue viendo lo aprobado). Mira «Qué cambia si lo publicas» → «Publicar ahora», y búscala en `/actualidad`; o «Programar» (hora del Táchira), o «Devolver con comentario». En una obra publicada, «Versiones» → «Volver a esta versión». «Ajustes del sitio» (en la demo, las cuentas sin verificar salen en la web con una línea que dice que están en proceso de confirmación; con el contenido real, el nombre, las cuentas, los contactos y la franja no se cambian) y «Redirecciones» |
| Coordinador de atención | `atencion.coordinacion@demo.test` | **Atención** → «Bandeja», con una pestaña por buzón («Ayudas · Vías · Corrupción · Otros · Todas»): todo lo de prueba menos las denuncias, que no ve nunca (desde el 04/12). Busca `DEMR01` → el caso con tres apoyos y un duplicado unido: «Ver contacto», «Escribir» → «Respuesta a la persona», «Pasar a» → «Cambiar el estado». «Tablero», «Mapa» («Ver el mapa»), «Cifras», «Respuestas guardadas» y, abajo de la bandeja, «Descargar CSV» |
| Responsable de área · Servicios públicos | `atencion.servicios@demo.test` | **Atención**: solo lo de su área (agua, luz, aseo…) o lo asignado a él, nunca denuncias. `DEMR02` (resuelto) y `DEMR03` (requiere información) son de su área: «Tomar el caso», una nota interna, «Subir evidencia» |
| Responsable de área · Vialidad y transporte | `atencion.vialidad@demo.test` | Lo mismo, de vialidad y transporte (`DEMR01` es suyo). Un caso de otra área no existe para él |
| Operador de denuncias | `atencion.denuncias@demo.test` | **Atención** → pestaña «Corrupción»: es el único que ve las denuncias. Sin punto en el mapa (su mapa está vacío) |
| Consulta y auditoría | `consulta@demo.test` | **Atención**: todo menos las denuncias, sin contactos y sin poder cambiar nada; «Cifras», «Registro» y el CSV sin contactos |
| Director de Comunicación · Alcaldía | `director.alcaldia@demo.test` | Solo **Reporte** (San Cristóbal): «Nuevo reporte» con fotos y «Mis reportes». El jefe lo ve en `/reporte/en-vivo`, Redes en `/reporte` |
| Director de Comunicación · Institución | `director.institucion@demo.test` | Solo **Reporte** (Instituto de Deportes (ejemplo)); no ve los de las alcaldías |

Con los roles de siempre: el **jefe** (`jefe@demo.test`) tiene «Web» (publica) y «Atención» (lee y ve las cifras);
**Administración** (`admin@demo.test`) tiene «Web» (abre «Ajustes del sitio»), «Atención» (abre «Áreas y plazos»,
nunca un caso) y en Ajustes → Equipo invita a los roles de la web y la atención.

**Sin entrar, como cualquier persona:** en `/atencion/nueva`, manda una solicitud de cada tipo (el formulario avisa
«Versión de prueba. No escriba datos reales.»); al final salen el código y la clave, con «Descargar comprobante
(PDF)». En
`/atencion/consultar`, abre estos **comprobantes de prueba** (el año es el en curso: hoy, `AC-2026-…`):

| Código | Clave | Qué es |
|---|---|---|
| `AC-<año>-DEMR01` | `K7QM-2HXP-9WRT-4BNE` | Reporte de un hueco en atención, con tres apoyos y un duplicado unido |
| `AC-<año>-DEMR02` | `R3PS-W8N2-DEMV-7QKA` | Reporte resuelto: espera que la persona confirme («¿Se resolvió el problema?»: «Sí, se resolvió» o «No, todavía no», que lo reabre) |
| `AC-<año>-DEMR03` | `H4JX-5ZTB-9CNF-W2YE` | Reporte que requiere información: se le puede agregar |

Una clave o un código equivocados dan siempre «No hay ninguna solicitud con esos datos.».

**Los tres buzones (desde el 04/12/2026).** En la portada, arriba, «Buzón de ayudas», «Reporte de vías» y «Buzón de
corrupción»; los tres se llenan en `/atencion/buzones` (una sola dirección). Cada uno termina con un código largo y la
frase clave que la persona escribe (o «Sugerir una frase»). En `/atencion/consultar`, con código y frase:

| Código | Frase clave | Qué es |
|---|---|---|
| `AC-DEMA-3PX9-K7QM-2HXP` | `caballo azul piedra sol` | Buzón de ayudas |
| `AC-DEMV-7Q2K-4BNE-W8RT` | `mango verde luna rio` | Reporte de vías, en atención |
| `AC-DEMD-9WRT-4BNE-K7QM` | `faro gaviota trigo canela` | Buzón de corrupción, requiere información (en el panel solo la ve `atencion.denuncias@demo.test`) |

En la demo, lo que alguien escriba en el Buzón de corrupción **no se guarda**: queda un texto de prueba, para que nadie
lea una denuncia real enviada por error. El mapa público de vías está en `/atencion/vias/mapa`.

Lo sembrado (todo con «(demo)»): 12 noticias publicadas (una más programada para dentro de dos días, un borrador y una
esperando aprobación), 14 obras en varios municipios y en los tres estados (una con un cambio esperando aprobación), 6
programas del Reporte Bernal (sin video real: la web no dibuja el reproductor y la vista previa dice «Video por
enlazar»), 8 documentos con su PDF de prueba (tres Semanarios), 4 avisos (uno vencido, que ya no sale), 10 preguntas
frecuentes, 4 indicadores con fuente inventada, las seis páginas base publicadas y 60 solicitudes de los seis tipos con
su historia, notas, respuestas, apoyos, archivos de prueba («sin analizar», con el aviso de la versión de prueba) y 7
publicadas en «Casos atendidos». Ningún correo sale: quedan en Ajustes → Buzón de correos.

**La versión publicada en Vercel trae el contenido real de la web oficial** (D-101): la franja dice «Versión de prueba
en revisión. No es el sitio oficial.» y no hay nada «(demo)» en las páginas públicas. Qué mirar:
- `/`: el nombre y el cargo con la foto de la portada oficial, «Atención ciudadana», el Reporte Bernal, «Últimas
  publicaciones», «Opinión», el último «Semanario» y los canales. «Gestión en cifras», «Casos atendidos», «Gestión y
  obras» y «Avisos de servicio» no salen (no hay nada real para ellos todavía) y el menú no tiene «Gestión».
- `/gobernador` (biografía, toma de posesión y condecoraciones, con su fuente), `/actualidad` (las 48 noticias más
  nuevas y 8 de opinión, con sus fotos), una nota, `/actualidad/semanario` (el PDF), `/reporte-bernal` (las emisiones
  del canal; si YouTube no respondió al construir, la página lleva al canal oficial) y `/canales` (una cuenta sale
  verificada solo si la enlaza el propio canal de YouTube del gobernador o la portada de la web oficial; sobre las
  demás, una sola línea dice que están en proceso de confirmación).
- `/transparencia`: las cifras de la atención son de las 60 solicitudes inventadas, y la página lo dice antes de la
  primera cifra.
- `/atencion`: siete preguntas frecuentes sobre cómo funciona la atención (de la plataforma, no de la web oficial).
- En el panel, «Web» tiene esas notas publicadas, cada una con «Traído de la web vieja». Las 60 solicitudes y los tres
  comprobantes siguen siendo inventados, igual que el resto del panel.
- En local se ve igual con `REAL_SITE_CONTENT=1 npm run build` (detrás de un proxy, con `NODE_USE_ENV_PROXY=1`) y
  después `npm start`. Lo que se baja queda en `.real-site/`, fuera de git; el próximo `npm run build` sin la variable
  lo borra y la demo vuelve al contenido inventado.

**Lo que puede perderse entre servidores** (D-39): en Vercel cada servidor tiene su base en memoria. Lo sembrado es igual
en todos, pero una noticia que crea el editor, lo que publica el aprobador o una solicitud nueva viven solo en el
servidor donde se hicieron: con otra cuenta o en otro teléfono pueden no verse. Con el contenido real, además, cada
servidor guarda su propia caché de las páginas (lo que alguien edite en uno no pasa a los demás por la caché), y en
Ajustes del sitio no se cambian el nombre, el cargo, las cuentas, los contactos ni la franja «No es el sitio oficial»:
cualquiera puede entrar a la demo, y nadie debe poder hacerla pasar por la web oficial. Para probar entre roles, lo más seguro
es lo sembrado (lo que ya espera aprobación y los tres comprobantes), o tu computadora con
`LOCAL_DATA_DIR=./.data npm run dev`, donde todo queda (`README.md`).

## Límites de la demostración
- La base es en memoria: si el servidor se reinicia (pasa en Vercel), vuelve a lo sembrado (en la versión publicada,
  el contenido real de la última construcción).
- El contenido real es una foto de la web oficial tomada al construir: lo que cambie allá aparece con la próxima
  construcción en Vercel. Si la web oficial no responde, se usa la foto anterior; si nunca hubo una, la demo sale con
  el contenido inventado y el registro de la construcción lo dice.
- Cada servidor de Vercel tiene su copia. Lo sembrado es igual en todos (mismos ids), pero lo que alguien crea vive
  solo en el servidor donde lo creó: crear algo con un rol y verlo con otro puede fallar. Por eso todo lo que hay que
  ver ya viene sembrado (D-39). Para probar creando cosas entre roles hace falta la base real. Lo mismo con Mensajes
  (ver arriba) y con el avance de los tutoriales, que se guarda en cada teléfono.
- Los videos de demostración no tienen archivo real detrás: «Descargar todo» baja el LEEME y el storyboard de la
  cancha de El Mirador (ese sí tiene su imagen) y dice cuántos archivos no se bajaron porque no están guardados. En el
  iPhone y el iPad, donde cada archivo tiene su «Bajar», la lista dice cuántos no se pueden bajar y cada video dice «No
  hay un archivo detrás.» en vez de «Bajar».
- Por lo mismo, las imágenes de la demo son muestras pequeñas: la imagen de un post se ve con la miniatura que se guardó
  con ella, y un video muestra esa miniatura en el reproductor pero no se reproduce (debajo dice «Video de demostración:
  no hay un video real detrás.»). Lo que se sube en la demo sí se ve y se reproduce entero.
- Ningún correo sale: todos quedan en Ajustes → Buzón de correos.
